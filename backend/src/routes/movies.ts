import { Router, Request, Response } from "express";
import axios from "axios";
import dotenv from "dotenv";
import { BACKEND_CACHE_TTL, buildCacheKey, sharedBackendCache } from "../utils/cache";
import { getHybridSimilarMedia } from "../services/similar.service";
dotenv.config();

const router = Router();
const proxyHttp = axios.create({ timeout: 12000 });

const PROXY_URL = process.env.PROXY_BASE_URL;

function cachedFetch<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
    return sharedBackendCache.getOrSet(key, ttlMs, fetcher);
}

router.get("/api/cache/stats", (_req: Request, res: Response) => {
    res.json({ success: true, stats: sharedBackendCache.getStats() });
});

router.post("/api/cache/invalidate", async (req: Request, res: Response) => {
    const body = (req.body || {}) as { key?: string; prefix?: string; includeProxy?: boolean };
    let cleared = 0;
    if (body.key) {
        cleared = sharedBackendCache.invalidate(body.key) ? 1 : 0;
    } else if (body.prefix) {
        cleared = sharedBackendCache.invalidateByPrefix(body.prefix);
    } else {
        cleared = sharedBackendCache.clear();
    }

    let proxyCleared: number | null = null;
    if (body.includeProxy && PROXY_URL) {
        try {
            const proxyRes = await proxyHttp.post(`${PROXY_URL}/cache/invalidate`, {
                key: body.key,
                prefix: body.prefix,
            });
            proxyCleared = Number(proxyRes.data?.cleared ?? 0);
        } catch {
            proxyCleared = null;
        }
    }

    res.json({
        success: true,
        cleared,
        proxyCleared,
        stats: sharedBackendCache.getStats(),
    });
});

async function fetchPopularMedia(mediaType: "movie" | "tv", limit: number) {
    const cacheLimit = limit <= 50 ? 50 : 100;
    const allItems = await cachedFetch(
        buildCacheKey("popular", { mediaType, limit: cacheLimit }),
        BACKEND_CACHE_TTL.POPULAR,
        async () => {
        const tmdbPageSize = 20;
        const pagesNeeded = Math.max(1, Math.ceil(cacheLimit / tmdbPageSize));
        const popularEndpoint = mediaType === "movie" ? "movies/popular" : "tv/popular";
        const fallbackEndpoint = mediaType === "movie" ? "films/page/1" : "shows/page/1";
        const fallbackKey = mediaType === "movie" ? "movies" : "shows";

        const pageResponses = await Promise.all(
            Array.from({ length: pagesNeeded }, (_, i) =>
                proxyHttp.get(`${PROXY_URL}/${popularEndpoint}`, { params: { page: i + 1 } })
            )
        );

        const seen = new Set<number>();
        const items: any[] = [];

        for (const res of pageResponses) {
            for (const item of res.data?.results || []) {
                if (!seen.has(item.id)) {
                    seen.add(item.id);
                    items.push(item);
                }
            }
        }

        // Fallback when remote proxy ignores ?page= and returns only the first 20 items
        if (items.length < cacheLimit) {
            try {
                const fallbackRes = await proxyHttp.get(`${PROXY_URL}/${fallbackEndpoint}`);
                const extraItems = (fallbackRes.data?.[fallbackKey] || [])
                    .filter((item: any) => !seen.has(item.id))
                    .sort((a: any, b: any) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0));

                for (const item of extraItems) {
                    if (items.length >= cacheLimit) break;
                    seen.add(item.id);
                    items.push(item);
                }
            } catch (fallbackErr) {
                console.warn(`Fallback fetch for ${mediaType} popular failed:`, fallbackErr);
            }
        }

        return items.slice(0, cacheLimit).map((item: any) => ({
            id: item.id,
            ...(mediaType === "movie" ? { title: item.title } : { name: item.name }),
            release_date: item.release_date || item.first_air_date,
            media_type: mediaType,
            poster_path: item.poster_path
                ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                : null,
        }));
    });
    return allItems.slice(0, limit);
}

function formatPlatformPlace(name?: string | null): string | null {
    if (!name) return null;
    const lower = name.toLowerCase();
    if (lower.includes("netflix")) return "On Netflix";
    if (lower.includes("amazon") || lower.includes("prime video")) return "On Prime Video";
    if (lower.includes("disney+ hotstar") || lower.includes("jiohotstar") || lower.includes("hotstar")) return "On JioHotstar";
    if (lower.includes("disney")) return "On Disney+";
    if (lower.includes("apple tv") || lower === "apple") return "On Apple TV+";
    if (lower.includes("hbo") || lower === "max") return "On Max";
    if (lower.includes("hulu")) return "On Hulu";
    if (lower.includes("paramount")) return "On Paramount+";
    if (lower.includes("peacock")) return "On Peacock";
    return `On ${name}`;
}

function inferStreamingCompany(companies: { name?: string }[] = []): string | null {
    for (const c of companies) {
        const lower = (c.name || "").toLowerCase();
        if (lower.includes("netflix")) return "On Netflix";
        if (lower.includes("amazon")) return "On Prime Video";
        if (lower.includes("apple")) return "On Apple TV+";
        if (lower.includes("hulu")) return "On Hulu";
    }
    return null;
}

const LOCAL_PROXY_URL = `http://localhost:${process.env.PORT_SERVER || 3001}`;

function getLocalToday(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

async function fetchUpcomingMedia(mediaType: "movie" | "tv", limit = 10) {
    const today = getLocalToday();
    const tomorrow = new Date(new Date(`${today}T00:00:00Z`).getTime() + 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
    return cachedFetch(
        buildCacheKey("upcoming", { date: today, mediaType, limit, v: 2 }),
        BACKEND_CACHE_TTL.UPCOMING,
        async () => {
        const proxyEndpoint = mediaType === "movie" ? "movies/upcoming" : "tv/upcoming";
        const proxyCandidates = Array.from(new Set([PROXY_URL, LOCAL_PROXY_URL].filter(Boolean) as string[]));

        for (const base of proxyCandidates) {
            try {
                const response = await axios.get(`${base}/${proxyEndpoint}`);
                const results = response.data?.results || [];
                if (Array.isArray(results) && results.length > 0) {
                    const filteredSorted = results
                        .filter((item: any) => {
                            const dateStr = item.release_date || item.first_air_date || "";
                            return Boolean(dateStr) && dateStr > today;
                        })
                        .sort((a: any, b: any) => {
                            const da = String(a.release_date || a.first_air_date || "");
                            const db = String(b.release_date || b.first_air_date || "");
                            return da.localeCompare(db);
                        })
                        .slice(0, limit)
                        .map((item: any) => ({
                            id: item.id,
                            ...(mediaType === "movie" ? { title: item.title } : { name: item.name }),
                            release_date: item.release_date || item.first_air_date || null,
                            release_place: item.release_place || (mediaType === "movie" ? "In Theatres" : "On Streaming"),
                            media_type: mediaType,
                            poster_path: item.poster_path
                                ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                                : null,
                        }));
                    if (filteredSorted.length > 0) {
                        return filteredSorted;
                    }
                }
            } catch {
                // Try next proxy candidate or fallback below
            }
        }

        const popularEndpoint = mediaType === "movie" ? "movies/popular" : "tv/popular";
        const [popularRes, popularPage2Res] = await Promise.all([
            axios.get(`${PROXY_URL}/${popularEndpoint}`, { params: { page: 1 } }),
            axios.get(`${PROXY_URL}/${popularEndpoint}`, { params: { page: 2 } }).catch(() => ({ data: { results: [] } })),
        ]);

        const seen = new Set<number>();
        const combined: any[] = [];
        for (const item of [...(popularRes.data?.results || []), ...(popularPage2Res.data?.results || [])]) {
            if (!seen.has(item.id) && item.poster_path) {
                seen.add(item.id);
                combined.push(item);
            }
        }

        if (mediaType === "movie") {
            const maxDate = new Date(new Date(`${today}T00:00:00Z`).getTime() + 120 * 24 * 60 * 60 * 1000)
                .toISOString()
                .slice(0, 10);
            let discoverCandidates: any[] = [];
            try {
                const [d1, d2] = await Promise.all([
                    axios.get(`${PROXY_URL}/discover/movie`, {
                        params: {
                            "primary_release_date.gte": tomorrow,
                            "primary_release_date.lte": maxDate,
                            sort_by: "popularity.desc",
                            page: 1,
                        },
                    }),
                    axios
                        .get(`${PROXY_URL}/discover/movie`, {
                            params: {
                                "primary_release_date.gte": tomorrow,
                                "primary_release_date.lte": maxDate,
                                sort_by: "popularity.desc",
                                page: 2,
                            },
                        })
                        .catch(() => ({ data: { results: [] } })),
                ]);
                const seenD = new Set<number>();
                discoverCandidates = [...(d1.data?.results || []), ...(d2.data?.results || [])]
                    .filter((m: any) => {
                        if (!m?.id || seenD.has(m.id) || !m.poster_path) return false;
                        seenD.add(m.id);
                        return (m.release_date || "") > today;
                    })
                    .sort((a: any, b: any) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0))
                    .slice(0, 15);
            } catch {
                discoverCandidates = [];
            }

            const upcomingCandidates = (
                discoverCandidates.length > 0
                    ? discoverCandidates
                    : combined.filter((m) => (m.release_date || "") > today)
            )
                .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)))
                .slice(0, limit);

            const enriched = await Promise.all(
                upcomingCandidates.map(async (movie: any) => {
                    try {
                        const detailRes = await axios.get(`${PROXY_URL}/movie/${movie.id}`);
                        const details = detailRes.data?.details || {};
                        const releaseDate = details.release_date || movie.release_date || null;
                        if (!releaseDate || releaseDate <= today) return null;
                        const streamingPlace = inferStreamingCompany(details.production_companies);
                        return {
                            id: movie.id,
                            title: movie.title,
                            release_date: releaseDate,
                            release_place: streamingPlace || "In Theatres",
                            media_type: "movie" as const,
                            poster_path: movie.poster_path
                                ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
                                : null,
                        };
                    } catch {
                        return {
                            id: movie.id,
                            title: movie.title,
                            release_date: movie.release_date || null,
                            release_place: "In Theatres",
                            media_type: "movie" as const,
                            poster_path: movie.poster_path
                                ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
                                : null,
                        };
                    }
                })
            );

            return enriched
                .filter((m): m is NonNullable<typeof m> => Boolean(m && m.release_date && m.release_date > today))
                .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)));
        }

        const tvCandidates = combined.slice(0, 18);
        const enrichedTv = await Promise.all(
            tvCandidates.map(async (show: any) => {
                try {
                    const detailRes = await axios.get(`${PROXY_URL}/tv/${show.id}`);
                    const details = detailRes.data?.details || {};
                    const nextAir = details.next_episode_to_air?.air_date || null;
                    const firstAir = details.first_air_date || show.first_air_date || null;
                    const releaseDate =
                        nextAir && nextAir > today
                            ? nextAir
                            : firstAir && firstAir > today
                              ? firstAir
                              : null;
                    const networkName = details.networks?.[0]?.name || null;
                    const releasePlace =
                        formatPlatformPlace(networkName) ||
                        inferStreamingCompany(details.production_companies) ||
                        "On Streaming";
                    return {
                        id: show.id,
                        name: show.name,
                        release_date: releaseDate,
                        release_place: releasePlace,
                        media_type: "tv" as const,
                        poster_path: show.poster_path
                            ? `https://image.tmdb.org/t/p/w500${show.poster_path}`
                            : null,
                    };
                } catch {
                    return {
                        id: show.id,
                        name: show.name,
                        release_date: null,
                        release_place: "On Streaming",
                        media_type: "tv" as const,
                        poster_path: show.poster_path
                            ? `https://image.tmdb.org/t/p/w500${show.poster_path}`
                            : null,
                    };
                }
            })
        );

        return enrichedTv
            .filter((t) => Boolean(t.release_date) && (t.release_date as string) > today)
            .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)))
            .slice(0, limit);
    });
}

router.get("/movies/upcoming", async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 20) : 10;

    try {
        const results = await fetchUpcomingMedia("movie", limit);
        res.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=7200");
        res.json(results);
    } catch (err) {
        console.error("Failed to fetch upcoming movies:", err);
        res.status(500).json({ error: "Failed to fetch upcoming movies" });
    }
});

router.get("/tv/upcoming", async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 20) : 10;

    try {
        const results = await fetchUpcomingMedia("tv", limit);
        res.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=7200");
        res.json(results);
    } catch (err) {
        console.error("Failed to fetch upcoming TV series:", err);
        res.status(500).json({ error: "Failed to fetch upcoming TV series" });
    }
});

router.get("/movies/popular", async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

    try {
        const results = await fetchPopularMedia("movie", limit);
        res.set("Cache-Control", "public, max-age=21600, stale-while-revalidate=43200");
        res.json(results);
    } catch (err) {
        console.log(err);
        res.status(500).json({
            error: "Error in fetching the content",
        });
    }
});

router.get("/tv/popular", async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

    try {
        const results = await fetchPopularMedia("tv", limit);
        res.set("Cache-Control", "public, max-age=21600, stale-while-revalidate=43200");
        res.json(results);
    } catch (err) {
        console.log(err);
        res.status(500).json({
            error: "Error in fetching the content",
        });
    }
});

router.get("/search", async (req: Request, res: Response) => {
    const query = req.query.q as string;

    if (!query) {
        return res.status(400).json({ error: "Query is required!!" });
    }
    try {
        const results = await cachedFetch(
            buildCacheKey("search", { query, v: 3 }),
            BACKEND_CACHE_TTL.SEARCH,
            async () => {
                const response = await proxyHttp.get(`${PROXY_URL}/search`, {
                    params: { query },
                });
                const content = Array.isArray(response.data?.content)
                    ? response.data.content
                    : [];

                const filtered = content.filter(
                    (item: any) =>
                        item && ["movie", "tv", "person"].includes(item.media_type)
                );

                const mapped = await Promise.all(
                    filtered.map(async (item: any) => {
                        if (item.media_type !== "person") {
                            return {
                                id: item.id,
                                title: item.title || item.name,
                                release_date: item.release_date || item.first_air_date || null,
                                overview: item.overview || "",
                                popularity: Number(item.popularity ?? 0),
                                media_type: item.media_type,
                                poster_path: item.poster_path
                                    ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                                    : null,
                            };
                        }

                        const rawKnownFor = Array.isArray(item.known_for)
                            ? item.known_for
                                  .filter((k: any) => k?.media_type === "movie" || k?.media_type === "tv")
                                  .map((k: any) => k?.title || k?.name)
                                  .filter((t: unknown): t is string => typeof t === "string" && t.length > 0)
                                  .slice(0, 3)
                            : [];

                        const preferredDepartment = item.known_for_department || null;
                        const preferredRole: "director" | "actor" | "crew" =
                            preferredDepartment === "Directing"
                                ? "director"
                                : preferredDepartment === "Acting"
                                  ? "actor"
                                  : "crew";

                        let profilePath: string | null = item.profile_path || null;
                        let role: "director" | "actor" | "crew" = preferredRole;
                        let knownFor: string[] = rawKnownFor;
                        let creditCount = 0;

                        try {
                            const personData = await cachedFetch<ProxyPersonPayload>(
                                buildCacheKey("person", { id: String(item.id) }),
                                BACKEND_CACHE_TTL.PERSON,
                                async () => {
                                    const pRes = await proxyHttp.get<ProxyPersonPayload>(
                                        `${PROXY_URL}/person/${item.id}`
                                    );
                                    return pRes.data;
                                }
                            );

                            if (!profilePath && personData?.person?.profile_path) {
                                profilePath = personData.person.profile_path;
                            }

                            const castList = (personData?.cast || []).filter(
                                (c) => c.media_type === "movie" || c.media_type === "tv"
                            );
                            const crewList = (personData?.crew || []).filter(
                                (c) => c.media_type === "movie" || c.media_type === "tv"
                            );
                            const directorList = crewList.filter((c) => c.job === "Director");

                            const directorCount = new Set(
                                directorList.map((c) => `${c.media_type}:${c.id}`)
                            ).size;
                            const actorCount = new Set(
                                castList.map((c) => `${c.media_type}:${c.id}`)
                            ).size;
                            const crewCount = new Set(
                                crewList.map((c) => `${c.media_type}:${c.id}`)
                            ).size;

                            const roleOptions: { role: "director" | "actor" | "crew"; count: number; list: ProxyPersonCredit[] }[] = [
                                { role: "director", count: directorCount, list: directorList },
                                { role: "actor", count: actorCount, list: castList },
                                { role: "crew", count: crewCount, list: crewList },
                            ];

                            const preferredMatch = roleOptions.find((o) => o.role === preferredRole && o.count > 0);
                            const fallbackMatch = roleOptions.find((o) => o.count > 0);
                            const chosen = preferredMatch || fallbackMatch;

                            if (!chosen) {
                                return null;
                            }

                            role = chosen.role;
                            creditCount = chosen.count;

                            if (knownFor.length === 0) {
                                const seenTitles = new Set<string>();
                                knownFor = [...chosen.list]
                                    .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0))
                                    .map((c) => c.title || c.name || "")
                                    .filter((t) => {
                                        if (!t || seenTitles.has(t)) return false;
                                        seenTitles.add(t);
                                        return true;
                                    })
                                    .slice(0, 3);
                            }

                            const hasBio = Boolean(personData?.person?.biography?.trim());
                            if (!profilePath && !hasBio && knownFor.length === 0) {
                                return null;
                            }
                        } catch {
                            // If /person/:id fails, keep only people with known movie/TV titles
                            if (rawKnownFor.length === 0) {
                                return null;
                            }
                        }

                        const roleDepartment =
                            role === "director"
                                ? "Directing"
                                : role === "actor"
                                  ? "Acting"
                                  : preferredDepartment;

                        return {
                            id: item.id,
                            title: item.name || item.title || "Unknown",
                            release_date: null,
                            overview: "",
                            popularity: Number(item.popularity ?? 0),
                            media_type: "person",
                            poster_path: null,
                            profile_path: profilePath
                                ? `https://image.tmdb.org/t/p/w185${profilePath}`
                                : null,
                            known_for_department: roleDepartment,
                            role,
                            known_for: knownFor,
                            credit_count: creditCount || undefined,
                        };
                    })
                );

                return mapped.filter((entry): entry is NonNullable<typeof entry> => entry !== null);
            }
        );

        res.set("Cache-Control", "public, max-age=600, stale-while-revalidate=1200");
        res.json(results);
    } catch (err) {
        console.error(err);
        res
            .status(500)
            .json({ error: "Something went wrong while fetching movies" });
    }
});

router.get("/content/:media_type/:id/similar", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 60) : 20;

    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const cacheLimit = limit <= 40 ? 40 : 60;
        const allSimilar = await cachedFetch(
            buildCacheKey("similar", { mediaType: media_type, id, bucket: cacheLimit, v: 2 }),
            BACKEND_CACHE_TTL.SIMILAR,
            async () => {
                return getHybridSimilarMedia(media_type as "movie" | "tv", String(id), cacheLimit);
            }
        );

        res.set("Cache-Control", "public, max-age=43200, stale-while-revalidate=86400");
        return res.json(allSimilar.slice(0, limit));
    } catch (fallbackErr) {
        console.error("Failed fetching similar content:", fallbackErr);
        return res.status(500).json({ error: "Failed to fetch similar content" });
    }
});

router.get("/content/:media_type/:id", async (req, res) => {
    const { media_type, id } = req.params;

    if (!["movie", "tv"].includes(media_type)) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const data = await cachedFetch(
            buildCacheKey("content", { mediaType: media_type, id, v: 5 }),
            BACKEND_CACHE_TTL.DETAILS,
            async () => {
                const response = await proxyHttp.get(`${PROXY_URL}/${media_type}/${id}`);
                const { details, crew, trailerKey, logoPath, watchAvailability } = response.data;
                return {
                    details,
                    crew,
                    trailerKey: trailerKey ?? null,
                    logoPath: logoPath ?? null,
                    watchAvailability: watchAvailability ?? null,
                };
            }
        );
        res.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=172800");
        res.json(data);
    } catch (err: any) {
        console.error(
            "Failed fetching content:",
            err.response?.status,
            err.response?.data
        );
        res.status(500).json({ error: "Failed to fetch content" });
    }
});

router.get("/content/tv/:id/season/:season", async(req: Request, res: Response) => {
    const{ id, season } = req.params;

    try {
        const Seasons = await cachedFetch(
            buildCacheKey("season", { id, season }),
            BACKEND_CACHE_TTL.SEASON,
            async () => {
                const response = await proxyHttp.get(`${PROXY_URL}/tv/${id}/season/${season}`);
                return response.data;
            }
        );
        res.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=172800");
        res.json({
            Seasons
        });
    } catch (err: any) {
        console.error(
            "Failed fetching content:",
            err.response?.status,
            err.response?.data
        );
        res.status(500).json({ error: "Failed to fetch content" });
    }
})

router.get('/posters', async(req: Request, res: Response) => {
    try{
        const posters = await cachedFetch("posters:w342:84", BACKEND_CACHE_TTL.POSTERS, async () => {
            const { data } = await proxyHttp.get<string[]>(`${PROXY_URL}/posters`);
            return data.slice(0, 84).map((url) => url.replace("/t/p/original/", "/t/p/w342/"));
        });
        res.set("Cache-Control", "public, max-age=21600, stale-while-revalidate=43200");
        res.json(posters);
    }catch(err){
        console.error(err);
        res.status(500).json("Failed to fetch posters from proxy")
    }
})

async function proxyPaginatedCatalog(
    primaryPath: string,
    fallbackPath: string,
    res: Response,
    label: string
) {
    try {
        const data = await cachedFetch(`catalog:${primaryPath}`, BACKEND_CACHE_TTL.CATALOG, async () => {
            try {
                const response = await proxyHttp.get(`${PROXY_URL}/${primaryPath}`);
                return response.data;
            } catch {
                const fallbackResponse = await proxyHttp.get(`${PROXY_URL}/${fallbackPath}`);
                return fallbackResponse.data;
            }
        });
        res.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=7200");
        return res.json(data);
    } catch (err: any) {
        console.error(`Failed in fetching ${label}:`, err?.message || err);
        return res.status(500).json({ error: `Failed to fetch ${label}` });
    }
}

router.get("/movies/page/:page", async (req: Request, res: Response) => {
    const page = req.params.page ?? "1";
    return proxyPaginatedCatalog(`movies/page/${page}`, `films/page/${page}`, res, "movies");
});

router.get("/films/page/:page", async (req: Request, res: Response) => {
    const page = req.params.page ?? "1";
    return proxyPaginatedCatalog(`movies/page/${page}`, `films/page/${page}`, res, "movies");
});

router.get("/series/page/:page", async (req: Request, res: Response) => {
    const page = req.params.page ?? "1";
    return proxyPaginatedCatalog(`series/page/${page}`, `shows/page/${page}`, res, "series");
});

router.get("/shows/page/:page", async (req: Request, res: Response) => {
    const page = req.params.page ?? "1";
    return proxyPaginatedCatalog(`series/page/${page}`, `shows/page/${page}`, res, "series");
});

interface ProxyPersonCredit {
    id?: number;
    media_type?: "movie" | "tv";
    title?: string;
    name?: string;
    poster_path?: string | null;
    release_date?: string | null;
    popularity?: number;
    vote_average?: number;
    vote_count?: number;
    character?: string;
    job?: string;
    department?: string;
}

interface ProxyPersonPayload {
    person: {
        id: number;
        name: string;
        biography: string;
        birthday: string | null;
        deathday: string | null;
        place_of_birth: string | null;
        profile_path: string | null;
        known_for_department: string | null;
    };
    cast: ProxyPersonCredit[];
    crew: ProxyPersonCredit[];
}

function formatPersonCredits(credits: ProxyPersonCredit[], roleLabelKey: "character" | "job") {
    const byKey = new Map<string, {
        id: number;
        media_type: "movie" | "tv";
        title: string;
        poster_path: string | null;
        release_date: string | null;
        popularity: number;
        vote_average: number;
        role_detail: string | null;
    }>();

    for (const item of credits) {
        if (!item.id || (item.media_type !== "movie" && item.media_type !== "tv")) continue;
        const key = `${item.media_type}:${item.id}`;
        const detail = roleLabelKey === "character" ? item.character : item.job;
        const existing = byKey.get(key);
        if (existing) {
            if (detail && existing.role_detail && !existing.role_detail.includes(detail)) {
                existing.role_detail = `${existing.role_detail}, ${detail}`;
            } else if (detail && !existing.role_detail) {
                existing.role_detail = detail;
            }
            continue;
        }

        byKey.set(key, {
            id: item.id,
            media_type: item.media_type,
            title: item.title || item.name || "Untitled",
            poster_path: item.poster_path
                ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
                : null,
            release_date: item.release_date || null,
            popularity: Number(item.popularity ?? 0),
            vote_average: Number(item.vote_average ?? 0),
            role_detail: detail || null,
        });
    }

    return Array.from(byKey.values()).sort((a, b) => {
        if (b.popularity !== a.popularity) return b.popularity - a.popularity;
        return String(b.release_date || "").localeCompare(String(a.release_date || ""));
    });
}

router.get("/person/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    const role = String(req.query.role || "actor").toLowerCase();

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ error: "Invalid person id" });
    }
    if (!["director", "actor", "crew"].includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
    }

    try {
        const raw = await cachedFetch<ProxyPersonPayload>(
            buildCacheKey("person", { id }),
            BACKEND_CACHE_TTL.PERSON,
            async () => {
                const response = await proxyHttp.get<ProxyPersonPayload>(`${PROXY_URL}/person/${id}`);
                return response.data;
            }
        );

        const rawList =
            role === "director"
                ? (raw.crew || []).filter((c) => c.job === "Director")
                : role === "crew"
                    ? raw.crew || []
                    : raw.cast || [];

        const credits = formatPersonCredits(rawList, role === "actor" ? "character" : "job");

        res.set("Cache-Control", "public, max-age=43200, stale-while-revalidate=86400");
        return res.json({
            person: {
                ...raw.person,
                profile_path: raw.person?.profile_path
                    ? `https://image.tmdb.org/t/p/w342${raw.person.profile_path}`
                    : null,
            },
            role,
            credits,
        });
    } catch (err: unknown) {
        console.error("Failed fetching person credits:", err);
        return res.status(500).json({ error: "Failed to fetch person credits" });
    }
});

interface ProxyNetworkPayload {
    network: {
        id: number;
        name: string;
        headquarters: string | null;
        homepage: string | null;
        origin_country: string | null;
        logo_path: string | null;
    };
    shows: {
        id: number;
        media_type: "tv";
        title: string;
        poster_path: string | null;
        release_date: string | null;
        popularity: number;
        vote_average: number;
    }[];
}

router.get("/network/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ error: "Invalid network id" });
    }

    try {
        const data = await cachedFetch<ProxyNetworkPayload>(
            buildCacheKey("network", { id }),
            BACKEND_CACHE_TTL.NETWORK,
            async () => {
                const response = await proxyHttp.get<ProxyNetworkPayload>(`${PROXY_URL}/network/${id}`);
                const payload = response.data;
                return {
                    network: {
                        ...payload.network,
                        logo_path: payload.network?.logo_path
                            ? `https://image.tmdb.org/t/p/w342${payload.network.logo_path}`
                            : null,
                    },
                    shows: (payload.shows || []).map((show) => ({
                        ...show,
                        poster_path: show.poster_path
                            ? `https://image.tmdb.org/t/p/w342${show.poster_path}`
                            : null,
                    })),
                };
            }
        );

        res.set("Cache-Control", "public, max-age=43200, stale-while-revalidate=86400");
        return res.json(data);
    } catch (err: unknown) {
        console.error("Failed fetching network shows:", err);
        return res.status(500).json({ error: "Failed to fetch network shows" });
    }
});


export function warmCache() {
    if (!PROXY_URL) return;
    void fetchPopularMedia("movie", 50).catch(() => {});
    void fetchPopularMedia("tv", 50).catch(() => {});
    setTimeout(() => {
        void fetchUpcomingMedia("movie", 10).catch(() => {});
        void fetchUpcomingMedia("tv", 10).catch(() => {});
    }, 2500);
    void cachedFetch("posters:w342:84", BACKEND_CACHE_TTL.POSTERS, async () => {
        const { data } = await proxyHttp.get<string[]>(`${PROXY_URL}/posters`);
        return data.slice(0, 84).map((url) => url.replace("/t/p/original/", "/t/p/w342/"));
    }).catch(() => {});
}

export default router;
