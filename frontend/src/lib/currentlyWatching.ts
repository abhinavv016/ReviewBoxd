import { prisma } from "@/lib/prisma";

export interface CurrentlyWatchingItem {
    tvId: string;
    seriesName: string;
    seriesPoster: string | null;
    seasonNumber: number;
    episodeNumber: number;
    episodeName: string;
    episodeStill: string | null;
    watchedCount: number;
    totalEpisodes: number;
    lastWatchedAt: string;
}

interface SeasonMeta {
    season_number: number;
    episode_count: number;
}

interface TvDetailPayload {
    details?: {
        name?: string;
        poster_path?: string | null;
        seasons?: { season_number?: number; episode_count?: number }[];
    };
}

interface SeasonPayload {
    Seasons?: {
        episodes?: {
            episode_number?: number;
            name?: string;
            still_path?: string | null;
            air_date?: string | null;
        }[];
    };
    episodes?: {
        episode_number?: number;
        name?: string;
        still_path?: string | null;
        air_date?: string | null;
    }[];
}

function findNextUnwatchedEpisode(
    seasons: SeasonMeta[],
    watchedSet: Set<string>,
    latestSeason: number,
    latestEpisode: number
): { seasonNumber: number; episodeNumber: number } | null {
    // 1. Prefer the first unwatched episode right after the most recently watched one
    for (const s of seasons) {
        if (s.season_number < latestSeason) continue;
        const startEp = s.season_number === latestSeason ? latestEpisode + 1 : 1;
        for (let ep = startEp; ep <= s.episode_count; ep++) {
            if (!watchedSet.has(`${s.season_number}:${ep}`)) {
                return { seasonNumber: s.season_number, episodeNumber: ep };
            }
        }
    }

    // 2. Wrap around to the earliest unwatched episode in the series
    for (const s of seasons) {
        for (let ep = 1; ep <= s.episode_count; ep++) {
            if (!watchedSet.has(`${s.season_number}:${ep}`)) {
                return { seasonNumber: s.season_number, episodeNumber: ep };
            }
        }
    }

    return null;
}

export async function getCurrentlyWatching(
    userId: string
): Promise<CurrentlyWatchingItem[]> {
    if (!userId) return [];

    try {
        const rows = await prisma.episodeWatch.findMany({
            where: { userId },
            orderBy: { watchedAt: "desc" },
            select: {
                tvId: true,
                seasonNumber: true,
                episodeNumber: true,
                watchedAt: true,
            },
        });

        if (rows.length === 0) return [];

        const grouped = new Map<
            string,
            {
                watchedSet: Set<string>;
                latestSeason: number;
                latestEpisode: number;
                lastWatchedAt: Date;
            }
        >();

        for (const row of rows) {
            let entry = grouped.get(row.tvId);
            if (!entry) {
                entry = {
                    watchedSet: new Set<string>(),
                    latestSeason: row.seasonNumber,
                    latestEpisode: row.episodeNumber,
                    lastWatchedAt: row.watchedAt,
                };
                grouped.set(row.tvId, entry);
            }
            entry.watchedSet.add(`${row.seasonNumber}:${row.episodeNumber}`);
        }

        const recentSeriesIds = Array.from(grouped.keys()).slice(0, 10);
        const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";

        const results = await Promise.all(
            recentSeriesIds.map(async (tvId): Promise<CurrentlyWatchingItem | null> => {
                const state = grouped.get(tvId)!;

                try {
                    const detailRes = await fetch(
                        `${backendUrl}/content/tv/${encodeURIComponent(tvId)}`,
                        {
                            next: { revalidate: 86400, tags: ["tmdb", "tmdb-details"] },
                            signal: AbortSignal.timeout(8000),
                        }
                    );
                    if (!detailRes.ok) return null;

                    const detailJson = (await detailRes.json()) as TvDetailPayload;
                    const details = detailJson?.details;
                    if (!details?.name) return null;

                    const seasons: SeasonMeta[] = Array.isArray(details.seasons)
                        ? details.seasons
                              .filter(
                                  (s): s is SeasonMeta =>
                                      typeof s?.season_number === "number" &&
                                      s.season_number > 0 &&
                                      typeof s?.episode_count === "number" &&
                                      s.episode_count > 0
                              )
                              .sort((a, b) => a.season_number - b.season_number)
                        : [];

                    if (seasons.length === 0) return null;

                    const totalEpisodes = seasons.reduce(
                        (sum, s) => sum + s.episode_count,
                        0
                    );

                    // Count only regular season watched episodes
                    let watchedCount = 0;
                    for (const s of seasons) {
                        for (let ep = 1; ep <= s.episode_count; ep++) {
                            if (state.watchedSet.has(`${s.season_number}:${ep}`)) {
                                watchedCount += 1;
                            }
                        }
                    }

                    // If user hasn't watched any regular episode or already finished the series, skip
                    if (watchedCount === 0 || watchedCount >= totalEpisodes) {
                        return null;
                    }

                    const nextEp = findNextUnwatchedEpisode(
                        seasons,
                        state.watchedSet,
                        state.latestSeason,
                        state.latestEpisode
                    );
                    if (!nextEp) return null;

                    let episodeName = `Episode ${nextEp.episodeNumber}`;
                    let episodeStill: string | null = null;

                    try {
                        const seasonRes = await fetch(
                            `${backendUrl}/content/tv/${encodeURIComponent(tvId)}/season/${nextEp.seasonNumber}`,
                            {
                                next: { revalidate: 86400, tags: ["tmdb", "tmdb-season"] },
                                signal: AbortSignal.timeout(8000),
                            }
                        );
                        if (seasonRes.ok) {
                            const seasonJson = (await seasonRes.json()) as SeasonPayload;
                            const rawEpisodes =
                                seasonJson?.Seasons?.episodes ?? seasonJson?.episodes ?? [];
                            const match = rawEpisodes.find(
                                (e) => Number(e.episode_number) === nextEp.episodeNumber
                            );
                            const todayIso = new Intl.DateTimeFormat("en-CA", {
                                timeZone: "Asia/Kolkata",
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                            }).format(new Date());
                            // If the next episode hasn't aired yet, don't show a Watch prompt for it
                            if (!match?.air_date || match.air_date > todayIso) {
                                return null;
                            }
                            if (match?.name) {
                                episodeName = match.name;
                            }
                            if (match?.still_path) {
                                episodeStill = match.still_path.startsWith("http")
                                    ? match.still_path
                                    : `https://image.tmdb.org/t/p/w500${match.still_path}`;
                            }
                        }
                    } catch {
                        // Fall back to generic episode name & series poster
                    }

                    const seriesPoster = details.poster_path
                        ? details.poster_path.startsWith("http")
                            ? details.poster_path
                            : `https://image.tmdb.org/t/p/w500${details.poster_path}`
                        : null;

                    return {
                        tvId,
                        seriesName: details.name,
                        seriesPoster,
                        seasonNumber: nextEp.seasonNumber,
                        episodeNumber: nextEp.episodeNumber,
                        episodeName,
                        episodeStill,
                        watchedCount,
                        totalEpisodes,
                        lastWatchedAt: state.lastWatchedAt.toISOString(),
                    };
                } catch {
                    return null;
                }
            })
        );

        return results.filter(
            (item): item is CurrentlyWatchingItem => item !== null
        );
    } catch (err) {
        console.error("Failed loading currently watching:", err);
        return [];
    }
}
