import axios from "axios";
import {
    AiRankedPick,
    CandidateSummary,
    ExtractedAskFilters,
    TmdbGenre,
    WatchSeedInput,
    extractAskFilters,
    rankAndExplainCandidates,
} from "./ai.service";

export interface VerifiedRecommendation {
    id: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath: string | null;
    releaseDate: string | null;
    rating: number;
    overview: string;
    reason: string;
}

interface RawTmdbItem {
    id: number;
    title?: string;
    name?: string;
    poster_path?: string | null;
    release_date?: string | null;
    first_air_date?: string | null;
    vote_average?: number;
    vote_count?: number;
    popularity?: number;
    genre_ids?: number[];
    overview?: string;
    media_type?: string;
}

interface CandidateRecord extends RawTmdbItem {
    resolvedMediaType: "movie" | "tv";
}

interface CacheEntry<T> {
    value: T;
    expiresAt: number;
}

const PROXY_URL = process.env.PROXY_BASE_URL;
const LOCAL_PROXY_URL = `http://localhost:${process.env.PORT_SERVER || 3001}`;

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 300;
const TEN_MIN = 10 * 60 * 1000;
const THIRTY_MIN = 30 * 60 * 1000;

async function cachedGet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now) {
        return hit.value as T;
    }

    const pending = inflight.get(key);
    if (pending) {
        return pending as Promise<T>;
    }

    const promise = loader()
        .then((val) => {
            if (cache.size >= MAX_CACHE_ENTRIES) {
                const oldest = cache.keys().next().value;
                if (oldest) cache.delete(oldest);
            }
            cache.set(key, { value: val, expiresAt: Date.now() + ttlMs });
            return val;
        })
        .finally(() => {
            inflight.delete(key);
        });

    inflight.set(key, promise);
    return promise;
}

async function fetchFromProxy<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
    const candidates = Array.from(new Set([LOCAL_PROXY_URL, PROXY_URL].filter(Boolean) as string[]));
    let lastErr: unknown = null;

    for (const base of candidates) {
        try {
            const res = await axios.get<T>(`${base}${path}`, {
                params,
                timeout: 12000,
            });
            return res.data;
        } catch (err) {
            lastErr = err;
        }
    }

    throw lastErr instanceof Error ? lastErr : new Error(`Proxy request failed for ${path}`);
}

export async function getTmdbGenres(): Promise<{ movie: TmdbGenre[]; tv: TmdbGenre[] }> {
    return cachedGet("tmdb:genres:v1", THIRTY_MIN, async () => {
        const data = await fetchFromProxy<{ movie?: TmdbGenre[]; tv?: TmdbGenre[] }>("/genres");
        return {
            movie: Array.isArray(data.movie) ? data.movie : [],
            tv: Array.isArray(data.tv) ? data.tv : [],
        };
    });
}

function buildExcludeSet(excludeIds: string[]): Set<string> {
    const set = new Set<string>();
    for (const raw of excludeIds) {
        const trimmed = String(raw).trim();
        if (!trimmed) continue;
        set.add(trimmed);
        // Support both typed ("movie:123") and bare ("123") exclusions cleanly
        const colonIdx = trimmed.indexOf(":");
        if (colonIdx !== -1) {
            set.add(trimmed.slice(colonIdx + 1));
        }
    }
    return set;
}

function isExcluded(excludeSet: Set<string>, mediaType: "movie" | "tv", id: number): boolean {
    return excludeSet.has(`${mediaType}:${id}`) || excludeSet.has(String(id));
}

function normalizeCandidateMap(
    items: Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }>,
    excludeSet: Set<string>
): Map<string, CandidateRecord> {
    const map = new Map<string, CandidateRecord>();
    for (const { item, mediaType } of items) {
        if (!item || typeof item.id !== "number" || !item.poster_path) continue;
        const title = (mediaType === "movie" ? item.title : item.name) || item.title || item.name;
        if (!title) continue;
        if (isExcluded(excludeSet, mediaType, item.id)) continue;

        const key = `${mediaType}:${item.id}`;
        if (!map.has(key)) {
            map.set(key, { ...item, resolvedMediaType: mediaType });
        }
    }
    return map;
}

function toCandidateSummary(
    record: CandidateRecord,
    genreLookup: Map<number, string>
): CandidateSummary {
    const title =
        (record.resolvedMediaType === "movie" ? record.title : record.name) ||
        record.title ||
        record.name ||
        "Untitled";
    const dateStr =
        (record.resolvedMediaType === "movie" ? record.release_date : record.first_air_date) ||
        record.release_date ||
        record.first_air_date ||
        "";

    return {
        tmdbId: record.id,
        mediaType: record.resolvedMediaType,
        title,
        year: dateStr ? dateStr.slice(0, 4) : "N/A",
        rating: Number((record.vote_average ?? 0).toFixed(1)),
        genreNames: (record.genre_ids || [])
            .map((gid) => genreLookup.get(gid))
            .filter((name): name is string => Boolean(name)),
        overview: record.overview || "",
    };
}

function toVerifiedRecommendation(record: CandidateRecord, reason: string): VerifiedRecommendation {
    const title =
        (record.resolvedMediaType === "movie" ? record.title : record.name) ||
        record.title ||
        record.name ||
        "Untitled";
    const releaseDate =
        (record.resolvedMediaType === "movie" ? record.release_date : record.first_air_date) ||
        record.release_date ||
        record.first_air_date ||
        null;

    return {
        id: record.id,
        mediaType: record.resolvedMediaType,
        title,
        posterPath: record.poster_path
            ? record.poster_path.startsWith("http")
                ? record.poster_path
                : `https://image.tmdb.org/t/p/w500${record.poster_path}`
            : null,
        releaseDate,
        rating: Number((record.vote_average ?? 0).toFixed(1)),
        overview: record.overview || "",
        reason,
    };
}

function hydrateVerifiedPicks(
    picks: AiRankedPick[],
    candidateMap: Map<string, CandidateRecord>,
    desiredCount: number,
    fallbackReason: string
): VerifiedRecommendation[] {
    const results: VerifiedRecommendation[] = [];
    const seen = new Set<string>();

    for (const pick of picks) {
        const key = `${pick.mediaType}:${pick.tmdbId}`;
        const record = candidateMap.get(key);
        if (!record || seen.has(key)) continue;
        seen.add(key);
        results.push(toVerifiedRecommendation(record, pick.reason));
        if (results.length >= desiredCount) return results;
    }

    // Only fill any shortage from verified TMDB candidates (never hallucinated)
    for (const [key, record] of candidateMap.entries()) {
        if (results.length >= desiredCount) break;
        if (seen.has(key)) continue;
        seen.add(key);
        results.push(toVerifiedRecommendation(record, fallbackReason));
    }

    return results;
}

function buildGenreLookup(genres: { movie: TmdbGenre[]; tv: TmdbGenre[] }): Map<number, string> {
    const map = new Map<number, string>();
    for (const g of genres.movie) map.set(g.id, g.name);
    for (const g of genres.tv) {
        if (!map.has(g.id)) map.set(g.id, g.name);
    }
    return map;
}

function buildBalancedPool(
    candidateMap: Map<string, CandidateRecord>,
    maxPoolSize: number,
    mediaTypePreference: "all" | "movie" | "tv",
    refreshVariation = 0
): CandidateRecord[] {
    const allRecords = Array.from(candidateMap.values());
    const score = (r: CandidateRecord) =>
        Number(r.vote_average ?? 0) * 10 + Math.min(Number(r.popularity ?? 0), 200) * 0.15;

    const movies = allRecords
        .filter((r) => r.resolvedMediaType === "movie")
        .sort((a, b) => score(b) - score(a));
    const tvs = allRecords
        .filter((r) => r.resolvedMediaType === "tv")
        .sort((a, b) => score(b) - score(a));

    if (refreshVariation > 0) {
        // Rotate slices gently on refresh so Gemini sees fresh candidates at the front
        const rotate = <T,>(arr: T[], shift: number): T[] => {
            if (arr.length <= 6) return arr;
            const offset = (shift * 7) % Math.max(1, Math.floor(arr.length / 2));
            return [...arr.slice(offset), ...arr.slice(0, offset)];
        };
        const rotatedMovies = rotate(movies, refreshVariation);
        const rotatedTvs = rotate(tvs, refreshVariation);
        movies.splice(0, movies.length, ...rotatedMovies);
        tvs.splice(0, tvs.length, ...rotatedTvs);
    }

    if (mediaTypePreference === "movie") return movies.slice(0, maxPoolSize);
    if (mediaTypePreference === "tv") return tvs.slice(0, maxPoolSize);

    const interleaved: CandidateRecord[] = [];
    const maxLen = Math.max(movies.length, tvs.length);
    for (let i = 0; i < maxLen && interleaved.length < maxPoolSize; i++) {
        const m = movies[i];
        if (m) interleaved.push(m);
        if (interleaved.length >= maxPoolSize) break;
        const t = tvs[i];
        if (t) interleaved.push(t);
    }
    return interleaved;
}

export async function recommendFromWatchHistory(params: {
    userId: string;
    seeds: WatchSeedInput[];
    excludeIds: string[];
    refreshVariation?: number;
}): Promise<{ recommendations: VerifiedRecommendation[] }> {
    const { userId, seeds, excludeIds, refreshVariation = 0 } = params;
    const limitedSeeds = seeds.slice(0, 10);
    if (limitedSeeds.length === 0) {
        return { recommendations: [] };
    }

    const seedSignature = limitedSeeds.map((s) => `${s.mediaType}:${s.id}:${s.rating}`).join(",");
    const cacheKey = `rec:history:${userId}:${seedSignature}:${excludeIds.length}`;

    const runPipeline = async () => {
        const genres = await getTmdbGenres();
        const genreLookup = buildGenreLookup(genres);
        const excludeSet = buildExcludeSet([
            ...excludeIds,
            ...limitedSeeds.map((s) => `${s.mediaType}:${s.id}`),
        ]);

        const page = refreshVariation > 0 ? (refreshVariation % 2) + 1 : 1;

        // Fetch TMDB recommendations & similar for up to 6 top recent seeds in parallel
        const activeSeeds = limitedSeeds.slice(0, 6);
        const seedFetches = await Promise.all(
            activeSeeds.flatMap((seed) => [
                fetchFromProxy<{ results?: RawTmdbItem[] }>(
                    `/${seed.mediaType}/${seed.id}/recommendations`,
                    { page }
                )
                    .then((d) =>
                        (d.results || []).map((item) => ({ item, mediaType: seed.mediaType }))
                    )
                    .catch(() => []),
                fetchFromProxy<{ results?: RawTmdbItem[] }>(
                    `/${seed.mediaType}/${seed.id}/similar`,
                    { page }
                )
                    .then((d) =>
                        (d.results || []).map((item) => ({ item, mediaType: seed.mediaType }))
                    )
                    .catch(() => []),
            ])
        );

        const rawItems: Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }> = seedFetches.flat();

        // Ensure both movies & TV series appear in candidate pool so All/Movies/Series tabs work seamlessly
        const movieCount = rawItems.filter((x) => x.mediaType === "movie").length;
        const tvCount = rawItems.filter((x) => x.mediaType === "tv").length;

        const supplements: Promise<Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }>>[] = [];
        if (movieCount < 18) {
            supplements.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/movie", {
                    sort_by: "vote_average.desc",
                    "vote_count.gte": 1000,
                    page,
                })
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "movie" as const })))
                    .catch(() => [])
            );
        }
        if (tvCount < 18) {
            supplements.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/tv", {
                    sort_by: "vote_average.desc",
                    "vote_count.gte": 400,
                    page,
                })
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "tv" as const })))
                    .catch(() => [])
            );
        }

        if (supplements.length > 0) {
            const extra = await Promise.all(supplements);
            rawItems.push(...extra.flat());
        }

        const candidateMap = normalizeCandidateMap(rawItems, excludeSet);
        const pool = buildBalancedPool(candidateMap, 65, "all", refreshVariation);
        const summaries = pool.map((r) => toCandidateSummary(r, genreLookup));

        const desiredCount = Math.min(26, summaries.length);
        const picks = await rankAndExplainCandidates({
            mode: "watch-history",
            candidates: summaries,
            desiredCount,
            watchSeeds: limitedSeeds,
            mediaTypePreference: "all",
            refreshVariation,
        });

        const topSeedTitle = limitedSeeds[0]?.title || "your favourites";
        const recommendations = hydrateVerifiedPicks(
            picks,
            candidateMap,
            desiredCount,
            `Recommended based on your high rating for ${topSeedTitle}.`
        );

        return { recommendations };
    };

    if (refreshVariation > 0) {
        return runPipeline();
    }

    return cachedGet(cacheKey, TEN_MIN, runPipeline);
}

export async function recommendByGenre(params: {
    movieGenreIds: number[];
    tvGenreIds: number[];
    selectedGenreNames: string[];
    mediaType: "all" | "movie" | "tv";
    excludeIds: string[];
    refreshVariation?: number;
}): Promise<{ recommendations: VerifiedRecommendation[] }> {
    const {
        movieGenreIds,
        tvGenreIds,
        selectedGenreNames,
        mediaType,
        excludeIds,
        refreshVariation = 0,
    } = params;

    const genreKey = `${movieGenreIds.join(",")}|${tvGenreIds.join(",")}|${mediaType}`;
    const cacheKey = `rec:genre:${genreKey}:${excludeIds.length}`;

    const runPipeline = async () => {
        const genres = await getTmdbGenres();
        const genreLookup = buildGenreLookup(genres);
        const excludeSet = buildExcludeSet(excludeIds);

        const basePage = refreshVariation > 0 ? (refreshVariation % 3) + 1 : 1;
        const pages = [basePage, basePage + 1];

        const calls: Promise<Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }>>[] = [];

        if ((mediaType === "all" || mediaType === "movie") && movieGenreIds.length > 0) {
            const andGenres = movieGenreIds.join(",");
            for (const page of pages) {
                calls.push(
                    fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/movie", {
                        with_genres: andGenres,
                        sort_by: "popularity.desc",
                        "vote_count.gte": movieGenreIds.length >= 3 ? 40 : 120,
                        page,
                    })
                        .then((d) =>
                            (d.results || []).map((item) => ({ item, mediaType: "movie" as const }))
                        )
                        .catch(() => [])
                );
            }
            if (movieGenreIds.length > 1) {
                // Supplement with OR discovery in case strict N-genre intersection has few titles
                calls.push(
                    fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/movie", {
                        with_genres: movieGenreIds.join("|"),
                        sort_by: "popularity.desc",
                        "vote_count.gte": 150,
                        page: basePage,
                    })
                        .then((d) =>
                            (d.results || []).map((item) => ({ item, mediaType: "movie" as const }))
                        )
                        .catch(() => [])
                );
            }
        }

        if ((mediaType === "all" || mediaType === "tv") && tvGenreIds.length > 0) {
            const andGenres = tvGenreIds.join(",");
            for (const page of pages) {
                calls.push(
                    fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/tv", {
                        with_genres: andGenres,
                        sort_by: "popularity.desc",
                        "vote_count.gte": tvGenreIds.length >= 3 ? 25 : 60,
                        page,
                    })
                        .then((d) =>
                            (d.results || []).map((item) => ({ item, mediaType: "tv" as const }))
                        )
                        .catch(() => [])
                );
            }
            if (tvGenreIds.length > 1) {
                calls.push(
                    fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/tv", {
                        with_genres: tvGenreIds.join("|"),
                        sort_by: "popularity.desc",
                        "vote_count.gte": 80,
                        page: basePage,
                    })
                        .then((d) =>
                            (d.results || []).map((item) => ({ item, mediaType: "tv" as const }))
                        )
                        .catch(() => [])
                );
            }
        }

        const fetched = (await Promise.all(calls)).flat();
        const candidateMap = normalizeCandidateMap(fetched, excludeSet);

        // Rank pool by number of matching selected genres first, then rating/popularity
        const targetMovieSet = new Set(movieGenreIds);
        const targetTvSet = new Set(tvGenreIds);
        const scoreGenreCandidate = (r: CandidateRecord) => {
            const targetSet = r.resolvedMediaType === "movie" ? targetMovieSet : targetTvSet;
            const overlap = (r.genre_ids || []).filter((gid) => targetSet.has(gid)).length;
            return overlap * 1000 + Number(r.vote_average ?? 0) * 10 + Math.min(Number(r.popularity ?? 0), 200) * 0.1;
        };

        const allRecords = Array.from(candidateMap.values());
        const rankedMovies = allRecords
            .filter((r) => r.resolvedMediaType === "movie")
            .sort((a, b) => scoreGenreCandidate(b) - scoreGenreCandidate(a));
        const rankedTvs = allRecords
            .filter((r) => r.resolvedMediaType === "tv")
            .sort((a, b) => scoreGenreCandidate(b) - scoreGenreCandidate(a));

        if (refreshVariation > 0) {
            const rotate = <T,>(arr: T[], shift: number): T[] => {
                if (arr.length <= 6) return arr;
                const offset = (shift * 5) % Math.max(1, Math.floor(arr.length / 2));
                return [...arr.slice(offset), ...arr.slice(0, offset)];
            };
            const rm = rotate(rankedMovies, refreshVariation);
            const rt = rotate(rankedTvs, refreshVariation);
            rankedMovies.splice(0, rankedMovies.length, ...rm);
            rankedTvs.splice(0, rankedTvs.length, ...rt);
        }

        const pool: CandidateRecord[] = [];
        if (mediaType === "movie") {
            pool.push(...rankedMovies.slice(0, 65));
        } else if (mediaType === "tv") {
            pool.push(...rankedTvs.slice(0, 65));
        } else {
            const maxLen = Math.max(rankedMovies.length, rankedTvs.length);
            for (let i = 0; i < maxLen && pool.length < 65; i++) {
                const m = rankedMovies[i];
                if (m) pool.push(m);
                if (pool.length >= 65) break;
                const t = rankedTvs[i];
                if (t) pool.push(t);
            }
        }

        const summaries = pool.map((r) => toCandidateSummary(r, genreLookup));

        const desiredCount = Math.min(24, summaries.length);
        const picks = await rankAndExplainCandidates({
            mode: "genre",
            candidates: summaries,
            desiredCount,
            selectedGenreNames,
            mediaTypePreference: mediaType,
            refreshVariation,
        });

        const genreLabel = selectedGenreNames.join(", ") || "selected genres";
        const recommendations = hydrateVerifiedPicks(
            picks,
            candidateMap,
            desiredCount,
            `Top match for ${genreLabel}.`
        );

        return { recommendations };
    };

    if (refreshVariation > 0) {
        return runPipeline();
    }

    return cachedGet(cacheKey, TEN_MIN, runPipeline);
}

function matchGenreIdsByName(names: string[], genreList: TmdbGenre[]): number[] {
    const matched: number[] = [];
    for (const rawName of names) {
        const lower = rawName.toLowerCase().trim();
        const found = genreList.find(
            (g) =>
                g.name.toLowerCase() === lower ||
                g.name.toLowerCase().includes(lower) ||
                lower.includes(g.name.toLowerCase())
        );
        if (found && !matched.includes(found.id)) {
            matched.push(found.id);
        }
    }
    return matched;
}

export async function recommendFromAskPrompt(params: {
    prompt: string;
    excludeIds: string[];
    refreshVariation?: number;
}): Promise<{
    recommendations: VerifiedRecommendation[];
    interpretedFilters: ExtractedAskFilters;
}> {
    const { prompt, excludeIds, refreshVariation = 0 } = params;
    const normalizedPrompt = prompt.trim();
    const cacheKey = `rec:ask:${normalizedPrompt.toLowerCase()}:${excludeIds.length}`;

    const runPipeline = async () => {
        const genres = await getTmdbGenres();
        const genreLookup = buildGenreLookup(genres);
        const extracted = await extractAskFilters(normalizedPrompt, genres);

        const rawItems: Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }> = [];
        const seedIdsToExclude = new Set<string>(excludeIds);

        // 1. Resolve similarTitles via /search -> fetch /recommendations & /similar
        if (extracted.similarTitles.length > 0) {
            const searchResults = await Promise.all(
                extracted.similarTitles.map((title) =>
                    fetchFromProxy<{ content?: RawTmdbItem[] }>("/search", { query: title })
                        .then((d) => d.content || [])
                        .catch(() => [])
                )
            );

            const seedTargets: Array<{ id: number; mediaType: "movie" | "tv" }> = [];
            for (const list of searchResults) {
                const match = list.find((item) => {
                    if (item.media_type !== "movie" && item.media_type !== "tv") return false;
                    if (extracted.mediaType !== "all" && item.media_type !== extracted.mediaType) {
                        return false;
                    }
                    return true;
                }) || list.find((item) => item.media_type === "movie" || item.media_type === "tv");

                if (match && (match.media_type === "movie" || match.media_type === "tv")) {
                    seedTargets.push({ id: match.id, mediaType: match.media_type });
                    seedIdsToExclude.add(`${match.media_type}:${match.id}`);
                }
            }

            const simPage = refreshVariation > 0 ? (refreshVariation % 2) + 1 : 1;
            const simFetches = await Promise.all(
                seedTargets.flatMap((t) => [
                    fetchFromProxy<{ results?: RawTmdbItem[] }>(
                        `/${t.mediaType}/${t.id}/recommendations`,
                        { page: simPage }
                    )
                        .then((d) => (d.results || []).map((item) => ({ item, mediaType: t.mediaType })))
                        .catch(() => []),
                    fetchFromProxy<{ results?: RawTmdbItem[] }>(
                        `/${t.mediaType}/${t.id}/similar`,
                        { page: simPage }
                    )
                        .then((d) => (d.results || []).map((item) => ({ item, mediaType: t.mediaType })))
                        .catch(() => []),
                ])
            );
            rawItems.push(...simFetches.flat());
        }

        // 2. Discover via extracted genres + year range + underrated thresholds
        const discoverPage = refreshVariation > 0 ? (refreshVariation % 3) + 1 : 1;
        const movieGenreIds = matchGenreIdsByName(extracted.genreNames, genres.movie);
        const tvGenreIds = matchGenreIdsByName(extracted.genreNames, genres.tv);

        const discoverCalls: Promise<Array<{ item: RawTmdbItem; mediaType: "movie" | "tv" }>>[] = [];

        if (extracted.mediaType === "all" || extracted.mediaType === "movie") {
            const movieParams: Record<string, string | number | boolean> = {
                sort_by: extracted.underrated ? "vote_average.desc" : "popularity.desc",
                "vote_count.gte": extracted.underrated ? 80 : 300,
                page: discoverPage,
            };
            if (extracted.underrated) movieParams["vote_average.gte"] = 7.0;
            if (movieGenreIds.length > 0) movieParams.with_genres = movieGenreIds.join(",");
            if (extracted.yearFrom) movieParams["primary_release_date.gte"] = `${extracted.yearFrom}-01-01`;
            if (extracted.yearTo) movieParams["primary_release_date.lte"] = `${extracted.yearTo}-12-31`;

            discoverCalls.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/movie", movieParams)
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "movie" as const })))
                    .catch(() => [])
            );
            // Second discover page for richer candidate diversity
            discoverCalls.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/movie", {
                    ...movieParams,
                    page: discoverPage + 1,
                })
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "movie" as const })))
                    .catch(() => [])
            );
        }

        if (extracted.mediaType === "all" || extracted.mediaType === "tv") {
            const tvParams: Record<string, string | number | boolean> = {
                sort_by: extracted.underrated ? "vote_average.desc" : "popularity.desc",
                "vote_count.gte": extracted.underrated ? 40 : 120,
                page: discoverPage,
            };
            if (extracted.underrated) tvParams["vote_average.gte"] = 7.2;
            if (tvGenreIds.length > 0) tvParams.with_genres = tvGenreIds.join(",");
            if (extracted.yearFrom) tvParams["first_air_date.gte"] = `${extracted.yearFrom}-01-01`;
            if (extracted.yearTo) tvParams["first_air_date.lte"] = `${extracted.yearTo}-12-31`;

            discoverCalls.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/tv", tvParams)
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "tv" as const })))
                    .catch(() => [])
            );
            discoverCalls.push(
                fetchFromProxy<{ results?: RawTmdbItem[] }>("/discover/tv", {
                    ...tvParams,
                    page: discoverPage + 1,
                })
                    .then((d) => (d.results || []).map((item) => ({ item, mediaType: "tv" as const })))
                    .catch(() => [])
            );
        }

        // 3. Optional keyword search supplement when no similarTitles or thematic prompt
        if (extracted.searchKeywords.length > 0 && rawItems.length < 30) {
            for (const kw of extracted.searchKeywords.slice(0, 2)) {
                discoverCalls.push(
                    fetchFromProxy<{ content?: RawTmdbItem[] }>("/search", { query: kw })
                        .then((d) =>
                            (d.content || [])
                                .filter((item): item is RawTmdbItem & { media_type: "movie" | "tv" } => {
                                    if (item.media_type !== "movie" && item.media_type !== "tv") return false;
                                    if (extracted.mediaType !== "all" && item.media_type !== extracted.mediaType) {
                                        return false;
                                    }
                                    return true;
                                })
                                .map((item) => ({ item, mediaType: item.media_type }))
                        )
                        .catch(() => [])
                );
            }
        }

        const extraItems = (await Promise.all(discoverCalls)).flat();
        rawItems.push(...extraItems);

        const excludeSet = buildExcludeSet(Array.from(seedIdsToExclude));
        const candidateMap = normalizeCandidateMap(rawItems, excludeSet);
        const pool = buildBalancedPool(candidateMap, 65, extracted.mediaType, refreshVariation);
        const summaries = pool.map((r) => toCandidateSummary(r, genreLookup));

        const desiredCount = Math.min(extracted.count, summaries.length);
        const picks = await rankAndExplainCandidates({
            mode: "ask",
            candidates: summaries,
            desiredCount,
            userPrompt: normalizedPrompt,
            mediaTypePreference: extracted.mediaType,
            refreshVariation,
        });

        const recommendations = hydrateVerifiedPicks(
            picks,
            candidateMap,
            desiredCount,
            `Matched to "${normalizedPrompt}".`
        );

        return {
            recommendations,
            interpretedFilters: extracted,
        };
    };

    if (refreshVariation > 0) {
        return runPipeline();
    }

    return cachedGet(cacheKey, TEN_MIN, runPipeline);
}
