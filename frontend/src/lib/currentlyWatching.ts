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
    status: "released" | "upcoming";
    airDate: string | null;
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
        next_episode_to_air?: {
            season_number?: number;
            episode_number?: number;
            name?: string | null;
            still_path?: string | null;
            air_date?: string | null;
        } | null;
    };
}

interface SeasonEpisodeRaw {
    episode_number?: number;
    name?: string;
    still_path?: string | null;
    air_date?: string | null;
}

interface SeasonPayload {
    Seasons?: {
        episodes?: SeasonEpisodeRaw[];
    };
    episodes?: SeasonEpisodeRaw[];
}

function getLocalTodayIso(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

function normalizeTmdbImage(path?: string | null): string | null {
    if (!path) return null;
    return path.startsWith("http")
        ? path
        : `https://image.tmdb.org/t/p/w500${path}`;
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

        const recentSeriesIds = Array.from(grouped.keys()).slice(0, 12);
        const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
        const todayIso = getLocalTodayIso();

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

                    if (watchedCount === 0) return null;

                    const seriesPoster = normalizeTmdbImage(details.poster_path);

                    // Find next unwatched episode in the series
                    const nextEp =
                        watchedCount < totalEpisodes
                            ? findNextUnwatchedEpisode(
                                  seasons,
                                  state.watchedSet,
                                  state.latestSeason,
                                  state.latestEpisode
                              )
                            : null;

                    if (nextEp) {
                        let episodeName = `Episode ${nextEp.episodeNumber}`;
                        let episodeStill: string | null = null;
                        let airDate: string | null = null;

                        try {
                            const seasonRes = await fetch(
                                `${backendUrl}/content/tv/${encodeURIComponent(tvId)}/season/${nextEp.seasonNumber}`,
                                {
                                    // Shorter revalidate so episodes flip from "upcoming" to "released" promptly
                                    next: { revalidate: 3600, tags: ["tmdb", "tmdb-season"] },
                                    signal: AbortSignal.timeout(8000),
                                }
                            );
                            if (seasonRes.ok) {
                                const seasonJson = (await seasonRes.json()) as SeasonPayload;
                                const rawEpisodes =
                                    seasonJson?.Seasons?.episodes ??
                                    seasonJson?.episodes ??
                                    [];
                                const match = rawEpisodes.find(
                                    (e) => Number(e.episode_number) === nextEp.episodeNumber
                                );
                                if (match?.name) {
                                    episodeName = match.name;
                                }
                                if (match?.still_path) {
                                    episodeStill = normalizeTmdbImage(match.still_path);
                                }
                                if (match?.air_date) {
                                    airDate = match.air_date;
                                }
                            }
                        } catch {
                            // Fall back to generic metadata
                        }

                        // Released episode → show Watch ("Up Next") card
                        if (airDate && airDate <= todayIso) {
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
                                status: "released",
                                airDate,
                            };
                        }

                        // Unreleased future episode → show Upcoming card
                        if (airDate && airDate > todayIso) {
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
                                status: "upcoming",
                                airDate,
                            };
                        }
                    }

                    // Fallback: check TMDB's next_episode_to_air for ongoing shows caught up to latest aired
                    const nextAir = details.next_episode_to_air;
                    if (
                        nextAir &&
                        typeof nextAir.air_date === "string" &&
                        typeof nextAir.season_number === "number" &&
                        typeof nextAir.episode_number === "number"
                    ) {
                        const isReleasedNow = nextAir.air_date <= todayIso;
                        return {
                            tvId,
                            seriesName: details.name,
                            seriesPoster,
                            seasonNumber: nextAir.season_number,
                            episodeNumber: nextAir.episode_number,
                            episodeName:
                                nextAir.name || `Episode ${nextAir.episode_number}`,
                            episodeStill: normalizeTmdbImage(nextAir.still_path),
                            watchedCount,
                            totalEpisodes,
                            lastWatchedAt: state.lastWatchedAt.toISOString(),
                            status: isReleasedNow ? "released" : "upcoming",
                            airDate: nextAir.air_date,
                        };
                    }

                    return null;
                } catch {
                    return null;
                }
            })
        );

        const valid = results.filter(
            (item): item is CurrentlyWatchingItem => item !== null
        );

        // Released ("Up Next") cards first (most recently watched), then Upcoming (soonest air date)
        const released = valid
            .filter((item) => item.status === "released")
            .sort((a, b) => b.lastWatchedAt.localeCompare(a.lastWatchedAt));
        const upcoming = valid
            .filter((item) => item.status === "upcoming")
            .sort((a, b) => (a.airDate || "").localeCompare(b.airDate || ""));

        return [...released, ...upcoming];
    } catch (err) {
        console.error("Failed loading currently watching:", err);
        return [];
    }
}
