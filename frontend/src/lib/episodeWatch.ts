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
    air_date?: string | null;
}

interface RawSeasonEpisode {
    episode_number?: number;
    air_date?: string | null;
}

function getLocalTodayIso(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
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

    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    const todayIso = getLocalTodayIso();
    let seasons: SeasonMeta[] = Array.isArray(providedSeasons) ? providedSeasons : [];

    if (seasons.length === 0) {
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
                        .map(
                            (s: {
                                season_number: number;
                                episode_count: number;
                                air_date?: string | null;
                            }) => ({
                                season_number: s.season_number,
                                episode_count: s.episode_count,
                                air_date: s.air_date ?? null,
                            })
                        );
                }
            }
        } catch {
            // Leave seasons empty if backend fetch fails; main series watch still succeeds
        }
    }

    // Fetch each season's episodes so only ALREADY-RELEASED episodes are marked watched
    const candidateSeasons = seasons.filter(
        (s) =>
            Number.isInteger(s.season_number) &&
            s.season_number >= 0 &&
            (!s.air_date || s.air_date <= todayIso)
    );

    const perSeasonEntries = await Promise.all(
        candidateSeasons.map(async (s) => {
            try {
                const seasonRes = await fetch(
                    `${backendUrl}/content/tv/${encodeURIComponent(tvKey)}/season/${s.season_number}`,
                    {
                        next: { revalidate: 86400, tags: ["tmdb", "tmdb-season"] },
                        signal: AbortSignal.timeout(10000),
                    }
                );
                if (!seasonRes.ok) return [];
                const payload = await seasonRes.json();
                const rawEpisodes: RawSeasonEpisode[] =
                    payload?.Seasons?.episodes ?? payload?.episodes ?? [];

                return rawEpisodes
                    .filter(
                        (ep) =>
                            typeof ep.episode_number === "number" &&
                            Number.isInteger(ep.episode_number) &&
                            ep.episode_number >= 1 &&
                            typeof ep.air_date === "string" &&
                            ep.air_date.length > 0 &&
                            ep.air_date <= todayIso
                    )
                    .map((ep) => ({
                        userId,
                        tvId: tvKey,
                        seasonNumber: s.season_number,
                        episodeNumber: ep.episode_number!,
                    }));
            } catch {
                return [];
            }
        })
    );

    const entries = perSeasonEntries.flat();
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
