import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import { CACHE_TTL, TtlCache, buildCacheKey } from "./cache";

dotenv.config({ path: ".env" });

const app = express();
app.use(cors());
app.use(express.json());


const TMDB_BEARER_TOKEN = process.env.TMDB_BEARER_TOKEN;
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/w342";
const PORT = process.env.PORT || process.env.PORT_SERVER || 3001;

if (!TMDB_BEARER_TOKEN) {
    throw new Error("❌ TMDB_BEARER_TOKEN is missing in .env");
}

const tmdbClient = axios.create({
    baseURL: TMDB_BASE_URL,
    timeout: 10000,
    headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
});

const proxyCache = new TtlCache(6000);

function cachedTmdbGet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    return proxyCache.getOrSet(key, ttlMs, loader);
}

// ---------------- Routes ---------------- //

app.get("/", (_req: Request, res: Response) => {
    res.json({ status: "ok", service: "reviewboxd-proxy" });
});

app.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", service: "reviewboxd-proxy" });
});

app.get("/cache/stats", (_req: Request, res: Response) => {
    res.json({ success: true, stats: proxyCache.getStats() });
});

app.post("/cache/invalidate", (req: Request, res: Response) => {
    const body = (req.body || {}) as { key?: string; prefix?: string };
    let cleared = 0;
    if (body.key) {
        cleared = proxyCache.invalidate(body.key) ? 1 : 0;
    } else if (body.prefix) {
        cleared = proxyCache.invalidateByPrefix(body.prefix);
    } else {
        cleared = proxyCache.clear();
    }
    res.json({ success: true, cleared, stats: proxyCache.getStats() });
});

app.get("/movies/popular", async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    try {
        const key = buildCacheKey("popular", { mediaType: "movie", page });
        const data = await cachedTmdbGet(key, CACHE_TTL.POPULAR, async () => {
            const resData = await tmdbClient.get("/movie/popular", { params: { page } });
            return resData.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch popular movies" });
    }
});

app.get("/tv/popular", async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    try {
        const key = buildCacheKey("popular", { mediaType: "tv", page });
        const data = await cachedTmdbGet(key, CACHE_TTL.POPULAR, async () => {
            const resData = await tmdbClient.get("/tv/popular", { params: { page } });
            return resData.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch popular TV shows" });
    }
});

function formatProviderPlace(name?: string | null): string | null {
    if (!name) return null;
    const lower = name.toLowerCase();
    if (lower.includes("netflix")) return "On Netflix";
    if (lower.includes("amazon") || lower.includes("prime video")) return "On Prime Video";
    if (lower.includes("disney+ hotstar") || lower.includes("jiohotstar") || lower.includes("hotstar")) return "On JioHotstar";
    if (lower.includes("disney")) return "On Disney+";
    if (lower.includes("apple tv")) return "On Apple TV+";
    if (lower.includes("hbo") || lower === "max") return "On Max";
    if (lower.includes("hulu")) return "On Hulu";
    if (lower.includes("paramount")) return "On Paramount+";
    if (lower.includes("peacock")) return "On Peacock";
    return `On ${name}`;
}

function pickWatchProvider(providersData: any): string | null {
    const results = providersData?.results || {};
    const regions = ["IN", "US", "GB"];
    for (const region of regions) {
        const flatrate = results[region]?.flatrate;
        if (Array.isArray(flatrate) && flatrate.length > 0) {
            return formatProviderPlace(flatrate[0]?.provider_name);
        }
    }
    return null;
}

function getTodayAndTomorrow() {
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
    const todayMs = new Date(`${today}T00:00:00Z`).getTime();
    const tomorrow = new Date(todayMs + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { today, tomorrow };
}

function pickRegionalTheatricalDate(details: any, fallbackDate: string | null): string | null {
    const inEntry = (details?.release_dates?.results || []).find(
        (r: { iso_3166_1: string }) => r.iso_3166_1 === "IN"
    );
    const theatrical = (inEntry?.release_dates || []).find(
        (d: { type: number; release_date?: string }) => (d.type === 3 || d.type === 2) && d.release_date
    );
    if (theatrical?.release_date) {
        return String(theatrical.release_date).slice(0, 10);
    }
    return fallbackDate || details?.release_date || null;
}

app.get("/movies/upcoming", async (_req: Request, res: Response) => {
    const { today, tomorrow } = getTodayAndTomorrow();
    const maxDate = new Date(new Date(`${today}T00:00:00Z`).getTime() + 120 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
    try {
        const upcomingSorted = await cachedTmdbGet(
            buildCacheKey("upcoming", { mediaType: "movie", date: today, v: 2 }),
            CACHE_TTL.UPCOMING,
            async () => {
            const [page1, page2] = await Promise.all([
                tmdbClient.get("/discover/movie", {
                    params: {
                        "primary_release_date.gte": tomorrow,
                        "primary_release_date.lte": maxDate,
                        sort_by: "popularity.desc",
                        include_adult: false,
                        language: "en-US",
                        page: 1,
                    },
                }),
                tmdbClient.get("/discover/movie", {
                    params: {
                        "primary_release_date.gte": tomorrow,
                        "primary_release_date.lte": maxDate,
                        sort_by: "popularity.desc",
                        include_adult: false,
                        language: "en-US",
                        page: 2,
                    },
                }),
            ]);

            const combined = [...(page1.data?.results || []), ...(page2.data?.results || [])];
            const seen = new Set<number>();
            const topUpcoming = combined
                .filter((movie: any) => {
                    if (seen.has(movie.id)) return false;
                    seen.add(movie.id);
                    return Boolean(movie.poster_path) && (movie.release_date || "") > today;
                })
                .sort((a: any, b: any) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0))
                .slice(0, 15);

            const enriched = await Promise.all(
                topUpcoming.map(async (movie: any) => {
                    try {
                        const detailRes = await tmdbClient.get(`/movie/${movie.id}`, {
                            params: { append_to_response: "release_dates,watch/providers" },
                        });
                        const details = detailRes.data;
                        const regionalDate = pickRegionalTheatricalDate(details, movie.release_date || null);
                        const releaseDate =
                            regionalDate && regionalDate > today
                                ? regionalDate
                                : movie.release_date || null;
                        if (!releaseDate || releaseDate <= today) return null;

                        const providerPlace = pickWatchProvider(details?.["watch/providers"]);
                        const releaseTypes: number[] = (details?.release_dates?.results || []).flatMap(
                            (r: any) => (r.release_dates || []).map((d: any) => d.type)
                        );
                        const isTheatrical = releaseTypes.includes(3) || releaseTypes.includes(2);
                        const companyPlace = (details?.production_companies || [])
                            .map((c: { name?: string }) => formatProviderPlace(c.name))
                            .find((p: string | null) => p && (p.includes("Netflix") || p.includes("Prime Video") || p.includes("Apple TV+") || p.includes("Disney+")));

                        const release_place =
                            providerPlace ||
                            (isTheatrical ? "In Theatres" : companyPlace || "In Theatres");

                        return {
                            id: movie.id,
                            title: movie.title,
                            release_date: releaseDate,
                            popularity: Number(movie.popularity ?? 0),
                            poster_path: movie.poster_path,
                            release_place,
                            media_type: "movie",
                        };
                    } catch {
                        return {
                            id: movie.id,
                            title: movie.title,
                            release_date: movie.release_date || null,
                            popularity: Number(movie.popularity ?? 0),
                            poster_path: movie.poster_path,
                            release_place: "In Theatres",
                            media_type: "movie",
                        };
                    }
                })
            );

            return enriched
                .filter((item): item is NonNullable<typeof item> => Boolean(item && item.release_date && item.release_date > today))
                .sort((a, b) => a.release_date!.localeCompare(b.release_date!))
                .slice(0, 10);
        });

        res.json({ results: upcomingSorted });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch upcoming movies" });
    }
});

app.get("/tv/upcoming", async (_req: Request, res: Response) => {
    const { today, tomorrow } = getTodayAndTomorrow();
    try {
        const upcomingSorted = await cachedTmdbGet(
            buildCacheKey("upcoming", { mediaType: "tv", date: today }),
            CACHE_TTL.UPCOMING,
            async () => {
            const [page1, page2] = await Promise.all([
                tmdbClient.get("/discover/tv", {
                    params: {
                        "first_air_date.gte": tomorrow,
                        sort_by: "popularity.desc",
                        include_adult: false,
                        language: "en-US",
                        page: 1,
                    },
                }),
                tmdbClient.get("/discover/tv", {
                    params: {
                        "first_air_date.gte": tomorrow,
                        sort_by: "popularity.desc",
                        include_adult: false,
                        language: "en-US",
                        page: 2,
                    },
                }),
            ]);

            const combined = [...(page1.data?.results || []), ...(page2.data?.results || [])];
            const seen = new Set<number>();
            const baseShows = combined
                .filter((show: any) => {
                    if (seen.has(show.id)) return false;
                    seen.add(show.id);
                    return Boolean(show.poster_path) && (show.first_air_date || "") > today;
                })
                .slice(0, 20);

            const enriched = await Promise.all(
                baseShows.map(async (show: any) => {
                    try {
                        const detailRes = await tmdbClient.get(`/tv/${show.id}`, {
                            params: { append_to_response: "watch/providers" },
                        });
                        const details = detailRes.data;
                        const releaseDate =
                            details?.next_episode_to_air?.air_date ||
                            details?.first_air_date ||
                            show.first_air_date ||
                            null;
                        if (!releaseDate || releaseDate <= today) return null;

                        const providerPlace = pickWatchProvider(details?.["watch/providers"]);
                        const networkPlace = formatProviderPlace(details?.networks?.[0]?.name);

                        return {
                            id: show.id,
                            name: show.name,
                            release_date: releaseDate,
                            poster_path: show.poster_path,
                            release_place: providerPlace || networkPlace || "On Streaming",
                            media_type: "tv",
                        };
                    } catch {
                        return {
                            id: show.id,
                            name: show.name,
                            release_date: show.first_air_date || null,
                            poster_path: show.poster_path,
                            release_place: "On Streaming",
                            media_type: "tv",
                        };
                    }
                })
            );

            return enriched
                .filter((item): item is NonNullable<typeof item> => Boolean(item && item.release_date && item.release_date > today))
                .sort((a, b) => a.release_date!.localeCompare(b.release_date!))
                .slice(0, 10);
        });

        res.json({ results: upcomingSorted });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch upcoming TV series" });
    }
});

app.get("/search", async (req: Request, res: Response) => {
    const query = req.query.query as string;
    if (!query) return res.status(400).json({ error: "Query is required" });

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("search", { query }),
            CACHE_TTL.SEARCH,
            async () => {
            const resData = await tmdbClient.get("/search/multi", { params: { query } });
            return resData.data;
        });
        res.json({ content: data.results });
    } catch (error: unknown) {
        console.error(error);
        res.status(500).json({ error: "Failed to search TMDB" });
    }
});

app.get("/genres", async (_req: Request, res: Response) => {
    try {
        const genres = await cachedTmdbGet("genres", CACHE_TTL.GENRES, async () => {
            const [movieRes, tvRes] = await Promise.all([
                tmdbClient.get("/genre/movie/list", { params: { language: "en-US" } }),
                tmdbClient.get("/genre/tv/list", { params: { language: "en-US" } }),
            ]);
            return {
                movie: movieRes.data?.genres || [],
                tv: tvRes.data?.genres || [],
            };
        });
        res.json(genres);
    } catch (error: unknown) {
        console.error("Failed fetching TMDB genres:", error);
        res.status(500).json({ error: "Failed to fetch TMDB genres" });
    }
});

app.get("/discover/:media_type", async (req: Request, res: Response) => {
    const { media_type } = req.params;
    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    const allowedParams = [
        "with_genres",
        "with_keywords",
        "sort_by",
        "page",
        "primary_release_date.gte",
        "primary_release_date.lte",
        "first_air_date.gte",
        "first_air_date.lte",
        "vote_count.gte",
        "vote_average.gte",
        "with_original_language",
    ];

    const params: Record<string, string | number | boolean> = {
        include_adult: false,
        language: "en-US",
        page: Number(req.query.page) || 1,
        sort_by: (req.query.sort_by as string) || "popularity.desc",
    };

    for (const key of allowedParams) {
        const val = req.query[key];
        if (typeof val === "string" && val.trim() !== "") {
            params[key] = val;
        }
    }

    const cacheKey = buildCacheKey(`discover:${media_type}`, params);
    try {
        const data = await cachedTmdbGet(cacheKey, CACHE_TTL.DISCOVER, async () => {
            const resData = await tmdbClient.get(`/discover/${media_type}`, { params });
            return resData.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error(`Failed discovering ${media_type}:`, error);
        res.status(500).json({ error: `Failed to discover ${media_type}` });
    }
});

app.get("/:media_type/:id/recommendations", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;
    const page = Number(req.query.page) || 1;

    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("recommendations", { mediaType: media_type, id, page }),
            CACHE_TTL.RECOMMENDATIONS,
            async () => {
            const resData = await tmdbClient.get(`/${media_type}/${id}/recommendations`, {
                params: { page, language: "en-US" },
            });
            return resData.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching TMDB recommendations:", error);
        res.status(500).json({ error: "Failed to fetch TMDB recommendations" });
    }
});

interface RawPersonCredit {
    id?: number;
    media_type?: string;
    title?: string;
    name?: string;
    poster_path?: string | null;
    release_date?: string;
    first_air_date?: string;
    popularity?: number;
    vote_average?: number;
    vote_count?: number;
    character?: string;
    job?: string;
    department?: string;
}

function trimPersonCredit(item: RawPersonCredit) {
    return {
        id: item.id,
        media_type: item.media_type,
        ...(item.title ? { title: item.title } : {}),
        ...(item.name ? { name: item.name } : {}),
        poster_path: item.poster_path ?? null,
        release_date: item.release_date || item.first_air_date || null,
        popularity: item.popularity ?? 0,
        vote_average: item.vote_average ?? 0,
        vote_count: item.vote_count ?? 0,
        ...(item.character ? { character: item.character } : {}),
        ...(item.job ? { job: item.job } : {}),
        ...(item.department ? { department: item.department } : {}),
    };
}

app.get("/person/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ error: "Invalid person id" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("person", { id }),
            CACHE_TTL.PERSON,
            async () => {
                const resData = await tmdbClient.get(`/person/${id}`, {
                    params: { append_to_response: "combined_credits" },
                });
                const p = resData.data || {};
                const cast: RawPersonCredit[] = Array.isArray(p.combined_credits?.cast)
                    ? p.combined_credits.cast
                    : [];
                const crew: RawPersonCredit[] = Array.isArray(p.combined_credits?.crew)
                    ? p.combined_credits.crew
                    : [];

                return {
                    person: {
                        id: p.id,
                        name: p.name,
                        biography: p.biography || "",
                        birthday: p.birthday || null,
                        deathday: p.deathday || null,
                        place_of_birth: p.place_of_birth || null,
                        profile_path: p.profile_path || null,
                        known_for_department: p.known_for_department || null,
                    },
                    cast: cast
                        .filter((c) => c.media_type === "movie" || c.media_type === "tv")
                        .map(trimPersonCredit),
                    crew: crew
                        .filter((c) => c.media_type === "movie" || c.media_type === "tv")
                        .map(trimPersonCredit),
                };
            }
        );
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching person credits:", error);
        res.status(500).json({ error: "Failed to fetch person credits" });
    }
});

app.get("/network/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ error: "Invalid network id" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("network", { id }),
            CACHE_TTL.NETWORK,
            async () => {
                const [networkRes, imagesRes, page1, page2, page3] = await Promise.all([
                    tmdbClient.get(`/network/${id}`),
                    tmdbClient.get(`/network/${id}/images`).catch(() => ({ data: { logos: [] } })),
                    tmdbClient.get("/discover/tv", {
                        params: {
                            with_networks: id,
                            sort_by: "popularity.desc",
                            include_adult: false,
                            language: "en-US",
                            page: 1,
                        },
                    }),
                    tmdbClient.get("/discover/tv", {
                        params: {
                            with_networks: id,
                            sort_by: "popularity.desc",
                            include_adult: false,
                            language: "en-US",
                            page: 2,
                        },
                    }).catch(() => ({ data: { results: [] } })),
                    tmdbClient.get("/discover/tv", {
                        params: {
                            with_networks: id,
                            sort_by: "popularity.desc",
                            include_adult: false,
                            language: "en-US",
                            page: 3,
                        },
                    }).catch(() => ({ data: { results: [] } })),
                ]);

                const net = networkRes.data || {};
                const logos = Array.isArray(imagesRes.data?.logos) ? imagesRes.data.logos : [];
                const logoPath = logos[0]?.file_path || net.logo_path || null;
                const rawShows = [
                    ...(page1.data?.results || []),
                    ...(page2.data?.results || []),
                    ...(page3.data?.results || []),
                ];

                const seen = new Set<number>();
                const shows = [];
                for (const s of rawShows) {
                    if (!s?.id || seen.has(s.id)) continue;
                    seen.add(s.id);
                    shows.push({
                        id: s.id,
                        media_type: "tv" as const,
                        title: s.name || s.original_name || "Untitled",
                        poster_path: s.poster_path ?? null,
                        release_date: s.first_air_date || null,
                        popularity: Number(s.popularity ?? 0),
                        vote_average: Number(s.vote_average ?? 0),
                    });
                }

                return {
                    network: {
                        id: net.id,
                        name: net.name,
                        headquarters: net.headquarters || null,
                        homepage: net.homepage || null,
                        origin_country: net.origin_country || null,
                        logo_path: logoPath,
                    },
                    shows,
                };
            }
        );
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching network shows:", error);
        res.status(500).json({ error: "Failed to fetch network shows" });
    }
});

app.get("/collection/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ error: "Invalid collection id" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("collection", { id }),
            CACHE_TTL.DETAILS,
            async () => {
                const resData = await tmdbClient.get(`/collection/${id}`, {
                    params: { language: "en-US" },
                });
                const c = resData.data || {};
                const parts = Array.isArray(c.parts) ? c.parts : [];
                return {
                    id: c.id,
                    name: c.name || null,
                    parts: parts.map((p: any) => ({
                        id: p.id,
                        title: p.title,
                        poster_path: p.poster_path ?? null,
                        release_date: p.release_date || null,
                        genre_ids: Array.isArray(p.genre_ids) ? p.genre_ids : [],
                        original_language: p.original_language || null,
                        popularity: Number(p.popularity ?? 0),
                        vote_average: Number(p.vote_average ?? 0),
                        vote_count: Number(p.vote_count ?? 0),
                    })),
                };
            }
        );
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching collection:", error);
        res.status(500).json({ error: "Failed to fetch collection" });
    }
});

app.get("/:media_type/:id/similar", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;
    const page = Number(req.query.page) || 1;

    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("similar", { mediaType: media_type, id, page }),
            CACHE_TTL.SIMILAR,
            async () => {
            const resData = await tmdbClient.get(`/${media_type}/${id}/similar`, { params: { page } });
            return resData.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching similar content:", error);
        res.status(500).json({ error: "Failed to fetch similar content" });
    }
});

interface RawVideo {
    site?: string;
    type?: string;
    official?: boolean;
    key?: string;
}

function pickYoutubeTrailerKey(videos: RawVideo[]): string | null {
    const yt = videos.filter((v) => v.site === "YouTube" && Boolean(v.key));
    const best =
        yt.find((v) => v.type === "Trailer" && v.official) ||
        yt.find((v) => v.type === "Trailer") ||
        yt.find((v) => v.type === "Teaser") ||
        yt[0];
    return best?.key || null;
}

interface WatchProviderItem {
    provider_id: number;
    provider_name: string;
    logo_path: string | null;
}

function normalizeProviders(list: unknown): WatchProviderItem[] {
    if (!Array.isArray(list)) return [];
    const seen = new Set<number>();
    const out: WatchProviderItem[] = [];
    for (const p of list as { provider_id?: number; provider_name?: string; logo_path?: string | null }[]) {
        const id = Number(p?.provider_id);
        if (!Number.isFinite(id) || seen.has(id) || !p?.provider_name) continue;
        seen.add(id);
        out.push({
            provider_id: id,
            provider_name: String(p.provider_name),
            logo_path: p.logo_path ?? null,
        });
        if (out.length >= 6) break;
    }
    return out;
}

function extractWatchAvailability(
    mediaType: string,
    rawDetails: any
): {
    region: string | null;
    link: string | null;
    streaming: WatchProviderItem[];
    rent: WatchProviderItem[];
    isTheatrical: boolean;
} {
    const results = rawDetails?.["watch/providers"]?.results || {};
    const regions = ["IN", "US", "GB"];

    let pickedRegion: string | null = null;
    let pickedEntry: any = null;

    // Prefer a region that has flatrate streaming options first
    for (const region of regions) {
        const entry = results[region];
        if (entry && Array.isArray(entry.flatrate) && entry.flatrate.length > 0) {
            pickedRegion = region;
            pickedEntry = entry;
            break;
        }
    }

    // Fallback to a region with rent/buy options
    if (!pickedEntry) {
        for (const region of regions) {
            const entry = results[region];
            if (
                entry &&
                ((Array.isArray(entry.rent) && entry.rent.length > 0) ||
                    (Array.isArray(entry.buy) && entry.buy.length > 0))
            ) {
                pickedRegion = region;
                pickedEntry = entry;
                break;
            }
        }
    }

    const streaming = normalizeProviders(pickedEntry?.flatrate);
    const rent = normalizeProviders([
        ...(Array.isArray(pickedEntry?.rent) ? pickedEntry.rent : []),
        ...(Array.isArray(pickedEntry?.buy) ? pickedEntry.buy : []),
    ]);

    let isTheatrical = false;
    if (mediaType === "movie") {
        const rdResults = Array.isArray(rawDetails?.release_dates?.results)
            ? rawDetails.release_dates.results
            : [];
        const targetRegions = rdResults.filter((r: { iso_3166_1?: string }) =>
            ["IN", "US", "GB"].includes(r.iso_3166_1 || "")
        );
        const searchList = targetRegions.length > 0 ? targetRegions : rdResults;
        isTheatrical = searchList.some((r: { release_dates?: { type?: number }[] }) =>
            (r.release_dates || []).some((d) => d.type === 2 || d.type === 3)
        );
    }

    return {
        region: pickedRegion,
        link: pickedEntry?.link || null,
        streaming,
        rent,
        isTheatrical,
    };
}

interface RawLogo {
    file_path?: string | null;
    iso_639_1?: string | null;
    vote_average?: number;
    vote_count?: number;
    width?: number;
    height?: number;
    aspect_ratio?: number;
}

function pickTitleLogo(logos: RawLogo[], originalLanguage?: string | null): string | null {
    const valid = logos.filter(
        (l): l is RawLogo & { file_path: string } =>
            typeof l?.file_path === "string" && l.file_path.trim().length > 0
    );
    if (valid.length === 0) return null;

    const getLangRank = (lang?: string | null): number => {
        if (lang === "en") return 0;
        if (originalLanguage && lang === originalLanguage) return 1;
        if (lang === null || lang === undefined || lang === "") return 2;
        return 3;
    };

    const scoreLogo = (l: RawLogo & { file_path: string }) => {
        const lower = l.file_path.toLowerCase();
        const formatRank = lower.endsWith(".png") ? 0 : lower.endsWith(".svg") ? 1 : 2;
        const votes = Number(l.vote_count ?? 0);
        const avg = Number(l.vote_average ?? 0);
        const aspect = Number(l.aspect_ratio ?? (l.height ? (l.width ?? 0) / l.height : 0));
        const aspectPenalty = aspect >= 1.2 && aspect <= 6 ? 0 : 1;
        return {
            langRank: getLangRank(l.iso_639_1),
            formatRank,
            aspectPenalty,
            weightedVote: avg * Math.log10(votes + 10) + Math.min(votes, 20) * 0.1,
            width: Number(l.width ?? 0),
        };
    };

    const sorted = [...valid].sort((a, b) => {
        const sa = scoreLogo(a);
        const sb = scoreLogo(b);
        if (sa.langRank !== sb.langRank) return sa.langRank - sb.langRank;
        if (sa.formatRank !== sb.formatRank) return sa.formatRank - sb.formatRank;
        if (sa.aspectPenalty !== sb.aspectPenalty) return sa.aspectPenalty - sb.aspectPenalty;
        if (sb.weightedVote !== sa.weightedVote) return sb.weightedVote - sa.weightedVote;
        return sb.width - sa.width;
    });

    return sorted[0]?.file_path ?? null;
}

app.get("/:media_type/:id", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;
    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const data = await cachedTmdbGet(
            buildCacheKey("detail", { mediaType: media_type, id, v: 6 }),
            CACHE_TTL.DETAILS,
            async () => {
            const append =
                media_type === "movie"
                    ? "videos,keywords,watch/providers,release_dates,images"
                    : "videos,keywords,watch/providers,images";
            const [details, crew] = await Promise.all([
                tmdbClient.get(`/${media_type}/${id}`, {
                    params: {
                        append_to_response: append,
                        include_image_language: "en,hi,ja,ko,fr,es,de,it,zh,ta,te,ml,pt,ru,tr,null",
                    },
                }),
                tmdbClient.get(`/${media_type}/${id}/credits`),
            ]);
            const rawDetails = { ...(details.data || {}) };
            const rawVideos: RawVideo[] = Array.isArray(rawDetails.videos?.results)
                ? rawDetails.videos.results
                : [];
            delete rawDetails.videos;
            const trailerKey = pickYoutubeTrailerKey(rawVideos);

            const rawLogos: RawLogo[] = Array.isArray(rawDetails.images?.logos)
                ? rawDetails.images.logos
                : [];
            const logoPath = pickTitleLogo(rawLogos, rawDetails.original_language ?? null);
            delete rawDetails.images;

            const watchAvailability = extractWatchAvailability(String(media_type), rawDetails);
            delete rawDetails["watch/providers"];
            delete rawDetails.release_dates;

            const rawKeywordsSource =
                media_type === "movie"
                    ? rawDetails.keywords?.keywords
                    : rawDetails.keywords?.results;
            const keywords: { id: number; name: string }[] = Array.isArray(rawKeywordsSource)
                ? rawKeywordsSource
                      .filter((k: { id?: number; name?: string }) => typeof k?.id === "number" && Boolean(k?.name))
                      .map((k: { id: number; name: string }) => ({ id: k.id, name: String(k.name) }))
                : [];
            delete rawDetails.keywords;

            const rawCast = Array.isArray(crew.data?.cast) ? crew.data.cast : [];
            const rawCrew = Array.isArray(crew.data?.crew) ? crew.data.crew : [];
            const directors = rawCrew.filter((p: { job?: string }) => p.job === "Director");
            const topCrew = rawCrew.slice(0, 100);
            const mergedCrew = Array.from(
                new Map([...directors, ...topCrew].map((p: { id?: number; name?: string; job?: string }) => [`${p.id ?? p.name}:${p.job ?? ""}`, p])).values()
            );

            return {
                details: rawDetails,
                trailerKey,
                logoPath,
                keywords,
                watchAvailability,
                crew: {
                    id: crew.data?.id,
                    cast: rawCast.slice(0, 100).map((c: { id?: number; name?: string; character?: string; profile_path?: string | null; popularity?: number }) => ({
                        id: c.id,
                        name: c.name,
                        character: c.character,
                        profile_path: c.profile_path ?? null,
                        popularity: c.popularity,
                    })),
                    crew: mergedCrew.map((c: { id?: number; name?: string; job?: string; department?: string; profile_path?: string | null; popularity?: number }) => ({
                        id: c.id,
                        name: c.name,
                        job: c.job,
                        department: c.department,
                        profile_path: c.profile_path ?? null,
                        popularity: c.popularity,
                    })),
                },
            };
        });
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching content:", error);
        res.status(500).json({ error: "Failed to fetch content" });
    }
});

app.get("/tv/:id/season/:season", async (req: Request, res: Response) => {
    const { id, season } = req.params;
    try {
        const data = await cachedTmdbGet(
            buildCacheKey("season", { id, season }),
            CACHE_TTL.SEASON,
            async () => {
            const response = await tmdbClient.get(`/tv/${id}/season/${season}`);
            return response.data;
        });
        res.json(data);
    } catch (error: unknown) {
        console.error("Failed fetching Seasons:", error);
        res.status(500).json({ error: "Failed to fetch Seasons" });
    }
});

app.get("/posters", async (_req: Request, res: Response) => {
    try {
        const posters = await cachedTmdbGet("posters:top100:w342", CACHE_TTL.POSTERS, async () => {
            const pageRequests = Array.from({ length: 5 }, (_, i) =>
                tmdbClient.get(`/movie/top_rated`, { params: { page: i + 1 } })
            );
            const response = await Promise.all(pageRequests);
            return response.flatMap((r) =>
                (r.data.results || [])
                    .filter((movie: { poster_path?: string }) => Boolean(movie.poster_path))
                    .map((movie: { poster_path: string }) => `${IMAGE_BASE}${movie.poster_path}`)
            );
        });
        res.json(posters);
    } catch (error: unknown) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch the posters" });
    }
});

async function handlePaginatedDiscover(
    endpoint: "/discover/movie" | "/discover/tv",
    resultKey: "movies" | "shows",
    totalKey: "totalMovies" | "totalShows",
    req: Request,
    res: Response
) {
    const page = parseInt(req.params.page!, 10) || 1;
    const tmdbPagesPerRequest = 2;
    const startTmdbPage = (page - 1) * tmdbPagesPerRequest + 1;

    try {
        const payload = await cachedTmdbGet(
            buildCacheKey("catalog", { endpoint, page }),
            CACHE_TTL.DISCOVER,
            async () => {
            const pageRequests = Array.from({ length: tmdbPagesPerRequest }, (_, i) =>
                tmdbClient.get(endpoint, {
                    params: {
                        page: startTmdbPage + i,
                        include_adult: false,
                        sort_by: "vote_count.desc",
                        language: "en-US",
                    },
                })
            );

            const responses = await Promise.all(pageRequests);
            const items = responses.flatMap((response) => response.data.results || []);
            const uniqueItems = Array.from(new Map(items.map((m) => [m.id, m])).values());
            return {
                currentPage: page,
                fetchedTmdbPages: `${startTmdbPage}–${startTmdbPage + tmdbPagesPerRequest - 1}`,
                [totalKey]: items.length,
                [resultKey]: uniqueItems,
            };
        });
        res.json(payload);
    } catch (error: unknown) {
        console.error(`Failed to fetch ${resultKey} from TMDB:`, error);
        res.status(500).json({ error: `Failed to fetch ${resultKey} from TMDB` });
    }
}

app.get("/movies/page/:page", (req: Request, res: Response) =>
    handlePaginatedDiscover("/discover/movie", "movies", "totalMovies", req, res)
);

app.get("/films/page/:page", (req: Request, res: Response) =>
    handlePaginatedDiscover("/discover/movie", "movies", "totalMovies", req, res)
);

app.get("/series/page/:page", (req: Request, res: Response) =>
    handlePaginatedDiscover("/discover/tv", "shows", "totalShows", req, res)
);

app.get("/shows/page/:page", (req: Request, res: Response) =>
    handlePaginatedDiscover("/discover/tv", "shows", "totalShows", req, res)
);


// ---------------- Start Server ---------------- //
app.listen(PORT, (err?: Error) => {
    if (err) {
        console.error(`Failed to start proxy server on port ${PORT}:`, err.message);
        process.exit(1);
    }
    console.log(`Server running at http://localhost:${PORT}`);
});