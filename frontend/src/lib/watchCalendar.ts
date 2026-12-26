import { prisma } from "@/lib/prisma";

export interface WatchCalendarMovieEntry {
    kind: "movie" | "series";
    id: string;
    title: string;
    posterPath: string | null;
    liked: boolean;
    dateKey: string;
    watchedAt: string;
}

export interface WatchCalendarEpisodeEntry {
    kind: "episode";
    tvId: string;
    seriesName: string;
    posterPath: string | null;
    seasonNumber: number;
    episodeNumber: number;
    dateKey: string;
    watchedAt: string;
}

export type WatchCalendarEntry = WatchCalendarMovieEntry | WatchCalendarEpisodeEntry;

export interface WatchCalendarData {
    byDate: Record<string, WatchCalendarEntry[]>;
    totalMovies: number;
    totalEpisodes: number;
    activeDays: number;
    todayKey: string;
}

function toLocalDateKey(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

function normalizeTmdbImage(path?: string | null): string | null {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `https://image.tmdb.org/t/p/w185${path.startsWith("/") ? path : `/${path}`}`;
}

interface TvMeta {
    name: string;
    posterPath: string | null;
}

async function fetchTvMeta(tvId: string): Promise<TvMeta | null> {
    const backendUrl = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
    try {
        const res = await fetch(`${backendUrl}/content/tv/${encodeURIComponent(tvId)}`, {
            next: { revalidate: 86400, tags: ["tmdb", "tmdb-details"] },
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as {
            details?: { name?: string; poster_path?: string | null };
        };
        if (!json?.details?.name) return null;
        return {
            name: json.details.name,
            posterPath: normalizeTmdbImage(json.details.poster_path),
        };
    } catch {
        return null;
    }
}

export async function getWatchCalendarData(userId: string): Promise<WatchCalendarData> {
    const todayKey = toLocalDateKey(new Date());
    if (!userId) {
        return { byDate: {}, totalMovies: 0, totalEpisodes: 0, activeDays: 0, todayKey };
    }

    const [watchedMovies, watchedEpisodes] = await Promise.all([
        prisma.watchedMovie.findMany({
            where: { userId },
            include: {
                media: {
                    select: {
                        id: true,
                        title: true,
                        posterPath: true,
                        mediaType: true,
                    },
                },
            },
            orderBy: { watchedAt: "desc" },
        }),
        prisma.episodeWatch.findMany({
            where: { userId },
            orderBy: [{ watchedAt: "desc" }, { seasonNumber: "asc" }, { episodeNumber: "asc" }],
            select: {
                tvId: true,
                seasonNumber: true,
                episodeNumber: true,
                watchedAt: true,
            },
        }),
    ]);

    // Build quick lookup from Media table first before hitting backend
    const tvMetaMap = new Map<string, TvMeta>();
    for (const wm of watchedMovies) {
        if (wm.media.mediaType === "tv") {
            tvMetaMap.set(String(wm.media.id), {
                name: wm.media.title,
                posterPath: normalizeTmdbImage(wm.media.posterPath),
            });
        }
    }

    const missingTvIds = Array.from(
        new Set(watchedEpisodes.map((ep) => ep.tvId).filter((id) => !tvMetaMap.has(id)))
    ).slice(0, 30);

    if (missingTvIds.length > 0) {
        const fetched = await Promise.all(
            missingTvIds.map(async (id) => ({ id, meta: await fetchTvMeta(id) }))
        );
        for (const { id, meta } of fetched) {
            if (meta) tvMetaMap.set(id, meta);
        }
    }

    const byDate: Record<string, WatchCalendarEntry[]> = {};
    const addEntry = (dateKey: string, entry: WatchCalendarEntry) => {
        if (!byDate[dateKey]) byDate[dateKey] = [];
        byDate[dateKey].push(entry);
    };

    let totalMovies = 0;
    for (const wm of watchedMovies) {
        const dateKey = toLocalDateKey(wm.watchedAt);
        const isTv = wm.media.mediaType === "tv";
        if (!isTv) totalMovies += 1;

        addEntry(dateKey, {
            kind: isTv ? "series" : "movie",
            id: String(wm.media.id),
            title: wm.media.title,
            posterPath: normalizeTmdbImage(wm.media.posterPath),
            liked: wm.liked,
            dateKey,
            watchedAt: wm.watchedAt.toISOString(),
        });
    }

    for (const ep of watchedEpisodes) {
        const dateKey = toLocalDateKey(ep.watchedAt);
        const meta = tvMetaMap.get(ep.tvId);
        addEntry(dateKey, {
            kind: "episode",
            tvId: ep.tvId,
            seriesName: meta?.name || `Series #${ep.tvId}`,
            posterPath: meta?.posterPath ?? null,
            seasonNumber: ep.seasonNumber,
            episodeNumber: ep.episodeNumber,
            dateKey,
            watchedAt: ep.watchedAt.toISOString(),
        });
    }

    return {
        byDate,
        totalMovies,
        totalEpisodes: watchedEpisodes.length,
        activeDays: Object.keys(byDate).length,
        todayKey,
    };
}
