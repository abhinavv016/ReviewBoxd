import { prisma } from "@/lib/prisma";

export interface EpisodeWatchSummary {
    watchedKeys: string[];
    bySeason: Record<number, number>;
    totalWatched: number;
}

export async function getEpisodeWatchSummary(
    userId: string,
    tvId: string
): Promise<EpisodeWatchSummary> {
    const rows = await prisma.episodeWatch.findMany({
        where: { userId, tvId: String(tvId) },
        select: { seasonNumber: true, episodeNumber: true },
    });

    const watchedKeys: string[] = [];
    const bySeason: Record<number, number> = {};

    for (const row of rows) {
        watchedKeys.push(`${row.seasonNumber}:${row.episodeNumber}`);
        bySeason[row.seasonNumber] = (bySeason[row.seasonNumber] ?? 0) + 1;
    }

    return {
        watchedKeys,
        bySeason,
        totalWatched: rows.length,
    };
}

interface SeasonMeta {
    season_number: number;
    episode_count: number;
}

export async function syncSeriesEpisodeWatches(
    userId: string,
    tvId: string,
    watched: boolean,
    providedSeasons?: SeasonMeta[]
): Promise<void> {
    const tvKey = String(tvId);

    if (!watched) {
        await prisma.episodeWatch.deleteMany({
            where: { userId, tvId: tvKey },
        });
        return;
    }

    let seasons: SeasonMeta[] = Array.isArray(providedSeasons) ? providedSeasons : [];

    if (seasons.length === 0) {
        const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
        try {
            const res = await fetch(`${backendUrl}/content/tv/${encodeURIComponent(tvKey)}`, {
                next: { revalidate: 86400 },
                signal: AbortSignal.timeout(10000),
            });
            if (res.ok) {
                const payload = await res.json();
                const rawSeasons = payload?.details?.seasons;
                if (Array.isArray(rawSeasons)) {
                    seasons = rawSeasons
                        .filter(
                            (s: { season_number?: number; episode_count?: number }) =>
                                typeof s?.season_number === "number" &&
                                s.season_number > 0 &&
                                typeof s?.episode_count === "number" &&
                                s.episode_count > 0
                        )
                        .map((s: { season_number: number; episode_count: number }) => ({
                            season_number: s.season_number,
                            episode_count: s.episode_count,
                        }));
                }
            }
        } catch {
            // Leave seasons empty if backend fetch fails; main series watch still succeeds
        }
    }

    const entries: {
        userId: string;
        tvId: string;
        seasonNumber: number;
        episodeNumber: number;
    }[] = [];

    for (const s of seasons) {
        if (!Number.isInteger(s.season_number) || s.season_number < 0) continue;
        const count = Math.min(Math.max(0, Math.floor(s.episode_count || 0)), 500);
        for (let ep = 1; ep <= count; ep++) {
            entries.push({
                userId,
                tvId: tvKey,
                seasonNumber: s.season_number,
                episodeNumber: ep,
            });
        }
    }

    if (entries.length === 0) return;

    // Insert in chunks to stay comfortably under query parameter limits
    const CHUNK_SIZE = 500;
    for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        await prisma.episodeWatch.createMany({
            data: entries.slice(i, i + CHUNK_SIZE),
            skipDuplicates: true,
        });
    }
}
