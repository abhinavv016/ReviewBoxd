import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config({ path: ".env" });

const app = express();
app.use(cors());
app.use(express.json());


const TMDB_BEARER_TOKEN = process.env.TMDB_BEARER_TOKEN;
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/original";
const PORT = process.env.PORT_SERVER || 3001;

if (!TMDB_BEARER_TOKEN) {
    throw new Error("❌ TMDB_BEARER_TOKEN is missing in .env");
}

// ---------------- Routes ---------------- //

app.get("/movies/popular", async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    try {
        const { data } = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params: { page },
        });
        res.json(data);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch popular movies" });
    }
});

app.get("/tv/popular", async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    try {
        const { data } = await axios.get(`${TMDB_BASE_URL}/tv/popular`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params: { page },
        });
        res.json(data);
    } catch (error: any) {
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
    const { today } = getTodayAndTomorrow();
    try {
        const [page1, page2] = await Promise.all([
            axios.get(`${TMDB_BASE_URL}/movie/upcoming`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: { region: "IN", language: "en-US", page: 1 },
            }),
            axios.get(`${TMDB_BASE_URL}/movie/upcoming`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: { region: "IN", language: "en-US", page: 2 },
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
                    const detailRes = await axios.get(`${TMDB_BASE_URL}/movie/${movie.id}`, {
                        headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                        params: { append_to_response: "release_dates,watch/providers" },
                    });
                    const details = detailRes.data;
                    const releaseDate = pickRegionalTheatricalDate(details, movie.release_date || null);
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

        const upcomingSorted = enriched
            .filter((item): item is NonNullable<typeof item> => Boolean(item && item.release_date && item.release_date > today))
            .slice(0, 10)
            .sort((a, b) => a.release_date!.localeCompare(b.release_date!));

        res.json({ results: upcomingSorted });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch upcoming movies" });
    }
});

app.get("/tv/upcoming", async (_req: Request, res: Response) => {
    const { today, tomorrow } = getTodayAndTomorrow();
    try {
        const [page1, page2] = await Promise.all([
            axios.get(`${TMDB_BASE_URL}/discover/tv`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: {
                    "first_air_date.gte": tomorrow,
                    sort_by: "popularity.desc",
                    include_adult: false,
                    language: "en-US",
                    page: 1,
                },
            }),
            axios.get(`${TMDB_BASE_URL}/discover/tv`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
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
                    const detailRes = await axios.get(`${TMDB_BASE_URL}/tv/${show.id}`, {
                        headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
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

        const upcomingSorted = enriched
            .filter((item): item is NonNullable<typeof item> => Boolean(item && item.release_date && item.release_date > today))
            .sort((a, b) => a.release_date!.localeCompare(b.release_date!))
            .slice(0, 10);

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
        const { data } = await axios.get(`${TMDB_BASE_URL}/search/multi`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params: { query },
        });
        res.json({ content: data.results });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: "Failed to search TMDB" });
    }
});

app.get("/genres", async (_req: Request, res: Response) => {
    try {
        const [movieRes, tvRes] = await Promise.all([
            axios.get(`${TMDB_BASE_URL}/genre/movie/list`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: { language: "en-US" },
            }),
            axios.get(`${TMDB_BASE_URL}/genre/tv/list`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: { language: "en-US" },
            }),
        ]);
        res.json({
            movie: movieRes.data?.genres || [],
            tv: tvRes.data?.genres || [],
        });
    } catch (error: any) {
        console.error("Failed fetching TMDB genres:", error.response?.status, error.response?.data || error.message);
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

    try {
        const { data } = await axios.get(`${TMDB_BASE_URL}/discover/${media_type}`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params,
        });
        res.json(data);
    } catch (error: any) {
        console.error(`Failed discovering ${media_type}:`, error.response?.status, error.response?.data || error.message);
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
        const { data } = await axios.get(`${TMDB_BASE_URL}/${media_type}/${id}/recommendations`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params: { page, language: "en-US" },
        });
        res.json(data);
    } catch (error: any) {
        console.error("Failed fetching TMDB recommendations:", error.response?.status, error.response?.data || error.message);
        res.status(500).json({ error: "Failed to fetch TMDB recommendations" });
    }
});

app.get("/:media_type/:id/similar", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;
    const page = Number(req.query.page) || 1;

    if (!["movie", "tv"].includes(media_type || "")) {
        return res.status(400).json({ error: "Invalid media_type" });
    }

    try {
        const { data } = await axios.get(`${TMDB_BASE_URL}/${media_type}/${id}/similar`, {
            headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            params: { page },
        });
        res.json(data);
    } catch (error: any) {
        console.error("Failed fetching similar content:", error.response?.status, error.response?.data || error.message);
        res.status(500).json({ error: "Failed to fetch similar content" });
    }
});

app.get("/:media_type/:id", async (req: Request, res: Response) => {
    const { media_type, id } = req.params;

    try {
        const [details, crew] = await Promise.all([
            axios.get(`${TMDB_BASE_URL}/${media_type}/${id}`, { headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` } }),
            axios.get(`${TMDB_BASE_URL}/${media_type}/${id}/credits`, { headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` } }),
        ]);

        res.json({
            details: details.data,
            crew: crew.data,
        });
    } catch (error: any) {
        console.error("Failed fetching content:", error.response?.status, error.response?.data || error.message);
        res.status(500).json({ error: "Failed to fetch content" });
    }
});

app.get("/tv/:id/season/:season", async (req: Request, res: Response) => {
    const { id, season } = req.params;
    try {
        const response = await axios.get(`${TMDB_BASE_URL}/tv/${id}/season/${season}`, {
            headers: {
                Authorization: `Bearer ${TMDB_BEARER_TOKEN}`
            }
        })
        res.json(response.data)
    } catch (error: any) {
        console.error("Failed fetching Seasons:", error.response?.status, error.response?.data || error.message);
        res.status(500).json({ error: "Failed to fetch Seasons" });
    }
})

app.get("/posters", async (req: Request, res: Response) => {

    try {
        const pageRequests = Array.from({ length: 10 }, (_, i) =>
            axios.get(`${TMDB_BASE_URL}/movie/top_rated?page=${i + 1}`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
            })
        )
        const response = await Promise.all(pageRequests)

        const posters = response.flatMap(response =>
            response.data.results.map(
                (movie: { poster_path: string }) => `${IMAGE_BASE}${movie.poster_path}`
            )
        )
        res.json(posters);
    } catch (error: any) {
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
        const pageRequests = Array.from({ length: tmdbPagesPerRequest }, (_, i) =>
            axios.get(`${TMDB_BASE_URL}${endpoint}`, {
                headers: { Authorization: `Bearer ${TMDB_BEARER_TOKEN}` },
                params: {
                    page: startTmdbPage + i,
                    include_adult: false,
                    sort_by: "vote_count.desc",
                    language: "en-US",
                },
            })
        );

        const responses = await Promise.all(pageRequests);
        const items = responses.flatMap((response) => response.data.results);
        const uniqueItems = Array.from(new Map(items.map((m) => [m.id, m])).values());
        res.json({
            currentPage: page,
            fetchedTmdbPages: `${startTmdbPage}–${startTmdbPage + tmdbPagesPerRequest - 1}`,
            [totalKey]: items.length,
            [resultKey]: uniqueItems,
        });
    } catch (error: any) {
        console.error(`Failed to fetch ${resultKey} from TMDB:`, error.response?.data || error.message);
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
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});