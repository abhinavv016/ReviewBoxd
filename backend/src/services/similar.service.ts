import axios from "axios";

const PROXY_URL = process.env.PROXY_BASE_URL;
const LOCAL_PROXY_URL = `http://localhost:${process.env.PORT_SERVER || 3001}`;
const proxyHttp = axios.create({ timeout: 12000 });

export interface SimilarResultItem {
    id: number;
    title?: string;
    name?: string;
    release_date: string | null;
    media_type: "movie" | "tv";
    poster_path: string | null;
}

interface RawKeyword {
    id: number;
    name: string;
}

interface RawTmdbCandidate {
    id?: number;
    title?: string;
    name?: string;
    poster_path?: string | null;
    release_date?: string | null;
    first_air_date?: string | null;
    genre_ids?: number[];
    original_language?: string | null;
    popularity?: number;
    vote_average?: number;
    vote_count?: number;
    media_type?: string;
}

type SignalSource =
    | "collection"
    | "recommendations"
    | "discover_genres"
    | "discover_keywords"
    | "same_creator"
    | "similar";

interface CandidateEntry {
    id: number;
    title: string | undefined;
    name: string | undefined;
    posterPath: string | null;
    releaseDate: string | null;
    genreIds: Set<number>;
    originalLanguage: string | null;
    popularity: number;
    voteAverage: number;
    voteCount: number;
    sources: Set<SignalSource>;
    bestRankBySource: Partial<Record<SignalSource, number>>;
}

// Generic meta-tags that create noisy matches in TMDB keyword discovery
const NOISY_KEYWORDS = new Set([
    "duringcreditsstinger",
    "aftercreditsstinger",
    "based on novel or book",
    "based on book",
    "based on true story",
    "based on comic",
    "sequel",
    "remake",
    "reboot",
    "woman director",
    "independent film",
    "live action and animation",
    "imax",
    "3d",
    "black and white",
    "flashback",
    "voice over",
    "narrator",
    "anthology",
]);

function getProxyCandidates(): string[] {
    return Array.from(new Set([PROXY_URL, LOCAL_PROXY_URL].filter(Boolean) as string[]));
}

async function fetchFromProxy<T>(
    path: string,
    params?: Record<string, string | number | boolean>
): Promise<T> {
    const candidates = getProxyCandidates();
    let lastErr: unknown = null;

    for (const base of candidates) {
        try {
            const res = await proxyHttp.get<T>(`${base}${path}`, { params });
            return res.data;
        } catch (err) {
            lastErr = err;
        }
    }

    throw lastErr instanceof Error ? lastErr : new Error(`Proxy request failed for ${path}`);
}

function getTodayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

function parseYear(dateStr?: string | null): number | null {
    if (!dateStr) return null;
    const match = String(dateStr).match(/^(\d{4})/);
    if (!match) return null;
    const year = Number(match[1]);
    return Number.isFinite(year) && year > 1880 && year < 2100 ? year : null;
}

function registerCandidate(
    pool: Map<number, CandidateEntry>,
    item: RawTmdbCandidate,
    source: SignalSource,
    rank: number,
    targetId: number
) {
    const itemId = Number(item?.id);
    if (!Number.isFinite(itemId) || itemId <= 0 || itemId === targetId) return;
    if (!item.poster_path) return;

    const releaseDate = item.release_date || item.first_air_date || null;
    const existing = pool.get(itemId);

    if (!existing) {
        const genreSet = new Set<number>(
            Array.isArray(item.genre_ids)
                ? item.genre_ids.filter((g) => typeof g === "number")
                : []
        );
        pool.set(itemId, {
            id: itemId,
            title: item.title,
            name: item.name,
            posterPath: item.poster_path,
            releaseDate,
            genreIds: genreSet,
            originalLanguage: item.original_language || null,
            popularity: Number(item.popularity ?? 0),
            voteAverage: Number(item.vote_average ?? 0),
            voteCount: Number(item.vote_count ?? 0),
            sources: new Set([source]),
            bestRankBySource: { [source]: rank },
        });
        return;
    }

    existing.sources.add(source);
    const prevRank = existing.bestRankBySource[source];
    if (prevRank === undefined || rank < prevRank) {
        existing.bestRankBySource[source] = rank;
    }

    if (!existing.title && item.title) existing.title = item.title;
    if (!existing.name && item.name) existing.name = item.name;
    if (!existing.releaseDate && releaseDate) existing.releaseDate = releaseDate;
    if (!existing.originalLanguage && item.original_language) {
        existing.originalLanguage = item.original_language;
    }
    if (Array.isArray(item.genre_ids)) {
        for (const gid of item.genre_ids) {
            if (typeof gid === "number") existing.genreIds.add(gid);
        }
    }
    existing.popularity = Math.max(existing.popularity, Number(item.popularity ?? 0));
    if (Number(item.vote_count ?? 0) > existing.voteCount) {
        existing.voteCount = Number(item.vote_count ?? 0);
        existing.voteAverage = Number(item.vote_average ?? 0);
    }
}

function jaccardSimilarity(sourceGenres: Set<number>, candidateGenres: Set<number>): number {
    if (sourceGenres.size === 0 || candidateGenres.size === 0) return 0;
    let shared = 0;
    for (const gid of sourceGenres) {
        if (candidateGenres.has(gid)) shared++;
    }
    if (shared === 0) return 0;
    const union = sourceGenres.size + candidateGenres.size - shared;
    return union > 0 ? shared / union : 0;
}

function scoreCandidate(
    candidate: CandidateEntry,
    sourceGenres: Set<number>,
    sourceLang: string | null,
    sourceYear: number | null,
    todayIso: string
): number {
    let score = 0;
    const sources = candidate.sources;
    const ranks = candidate.bestRankBySource;

    // 1. Same franchise / collection always leads
    if (sources.has("collection")) {
        score += 120;
    }

    // 2. TMDB collaborative /recommendations (rank-decayed)
    if (sources.has("recommendations")) {
        const rank = ranks.recommendations ?? 39;
        score += 16 + 26 * Math.max(0, 1 - rank / 39);
    }

    // 3. Genre Jaccard similarity (tighter match beats noisy multi-genre overlap)
    if (candidate.genreIds.size > 0 && sourceGenres.size > 0) {
        score += jaccardSimilarity(sourceGenres, candidate.genreIds) * 36;
    }

    // 4. Keyword / theme discovery signal (rank-decayed)
    if (sources.has("discover_keywords")) {
        const rank = ranks.discover_keywords ?? 19;
        score += 8 + 10 * Math.max(0, 1 - rank / 19);
    }

    // 5. Same genre combo discovery signal (rank-decayed)
    if (sources.has("discover_genres")) {
        const rank = ranks.discover_genres ?? 19;
        score += 6 + 8 * Math.max(0, 1 - rank / 19);
    }

    // 6. Same director (movie) or creator (TV)
    if (sources.has("same_creator")) {
        score += 22;
    }

    // 7. TMDB /similar kept strictly as a low-weight secondary tie-breaker
    if (sources.has("similar")) {
        const rank = ranks.similar ?? 39;
        score += 4 + 4 * Math.max(0, 1 - rank / 39);
    }

    // 8. Cross-source agreement bonus (major precision boost)
    const independentCount = sources.size;
    if (independentCount >= 3) {
        score += 14;
    } else if (independentCount === 2) {
        score += 8;
    }

    // 9. Language affinity
    if (sourceLang && candidate.originalLanguage && candidate.originalLanguage === sourceLang) {
        score += 10;
    }

    // 10. Release era proximity (decays linearly over 25 years)
    const candYear = parseYear(candidate.releaseDate);
    if (sourceYear && candYear) {
        const diff = Math.abs(sourceYear - candYear);
        score += 6 * Math.max(0, 1 - diff / 25);
    }

    // 11. Quality & vote reliability (prevents obscure spam entries from ranking high)
    const votes = candidate.voteCount;
    score += Math.min(7, Math.log10(votes + 1) * 1.9);
    if (votes >= 50 && candidate.voteAverage > 0) {
        score += (candidate.voteAverage / 10) * 5;
    } else if (
        votes > 0 &&
        votes < 20 &&
        !sources.has("collection") &&
        !sources.has("recommendations")
    ) {
        score -= 15;
    }

    // 12. Slightly de-prioritize unreleased entries unless part of the same collection
    if (!sources.has("collection") && (!candidate.releaseDate || candidate.releaseDate > todayIso)) {
        score -= 8;
    }

    return score;
}

function pickPrimaryCreatorId(
    mediaType: "movie" | "tv",
    details: any,
    crew: any
): number | null {
    if (mediaType === "movie") {
        const crewList = Array.isArray(crew?.crew) ? crew.crew : [];
        const director = crewList.find(
            (p: { id?: number; job?: string }) => p.job === "Director" && typeof p.id === "number"
        );
        return director?.id ?? null;
    }

    const creators = Array.isArray(details?.created_by) ? details.created_by : [];
    const creator = creators.find((c: { id?: number }) => typeof c?.id === "number");
    return creator?.id ?? null;
}

function pickThematicKeywordIds(rawKeywords: unknown): number[] {
    if (!Array.isArray(rawKeywords)) return [];
    const ids: number[] = [];
    for (const kw of rawKeywords as RawKeyword[]) {
        if (!kw || typeof kw.id !== "number" || !kw.name) continue;
        const normalized = kw.name.trim().toLowerCase();
        if (!normalized || NOISY_KEYWORDS.has(normalized)) continue;
        ids.push(kw.id);
        if (ids.length >= 6) break;
    }
    return ids;
}

export async function getHybridSimilarMedia(
    mediaType: "movie" | "tv",
    id: string,
    cacheLimit: number
): Promise<SimilarResultItem[]> {
    const targetId = Number(id);
    const todayIso = getTodayIso();

    // Step 1: Load source title metadata (details + keywords + crew)
    const detailPayload = await fetchFromProxy<{
        details?: any;
        crew?: any;
        keywords?: RawKeyword[];
    }>(`/${mediaType}/${id}`);

    const details = detailPayload?.details || {};
    const crew = detailPayload?.crew || {};
    const rawKeywords = detailPayload?.keywords || [];

    const sourceGenreIds = new Set<number>(
        (Array.isArray(details.genres) ? details.genres : [])
            .map((g: { id?: number }) => Number(g?.id))
            .filter((g: number) => Number.isFinite(g) && g > 0)
    );
    const genreList = Array.from(sourceGenreIds);
    const sourceLang: string | null = details.original_language || null;
    const sourceYear = parseYear(details.release_date || details.first_air_date);
    const collectionId: number | null =
        mediaType === "movie" && typeof details.belongs_to_collection?.id === "number"
            ? details.belongs_to_collection.id
            : null;
    const creatorId = pickPrimaryCreatorId(mediaType, details, crew);
    const keywordIds = pickThematicKeywordIds(rawKeywords);
    const minDiscoverVotes = mediaType === "movie" ? 50 : 20;

    // Step 2: Fetch multi-source candidate pool in parallel
    const tasks: Promise<void>[] = [];
    const pool = new Map<number, CandidateEntry>();

    // Source A: TMDB collaborative /recommendations (pages 1 & 2)
    tasks.push(
        Promise.all([
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/${mediaType}/${id}/recommendations`, { page: 1 }),
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/${mediaType}/${id}/recommendations`, { page: 2 }).catch(() => ({ results: [] })),
        ])
            .then(([p1, p2]) => {
                const combined = [...(p1.results || []), ...(p2.results || [])];
                combined.forEach((item, idx) => registerCandidate(pool, item, "recommendations", idx, targetId));
            })
            .catch(() => {})
    );

    // Source B: Same franchise / collection (movies only)
    if (collectionId) {
        tasks.push(
            fetchFromProxy<{ parts?: RawTmdbCandidate[] }>(`/collection/${collectionId}`)
                .then((data) => {
                    (data.parts || []).forEach((item, idx) =>
                        registerCandidate(pool, item, "collection", idx, targetId)
                    );
                })
                .catch(() => {})
        );
    }

    // Source C: TMDB /discover by top genre combo (+ same language + vote floor)
    if (genreList.length > 0) {
        const topGenres = genreList.slice(0, 2).join(",");
        const discoverParams: Record<string, string | number | boolean> = {
            with_genres: topGenres,
            sort_by: "popularity.desc",
            "vote_count.gte": minDiscoverVotes,
            page: 1,
        };
        if (sourceLang) discoverParams.with_original_language = sourceLang;

        tasks.push(
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/discover/${mediaType}`, discoverParams)
                .then((data) => {
                    (data.results || []).forEach((item, idx) =>
                        registerCandidate(pool, item, "discover_genres", idx, targetId)
                    );
                })
                .catch(() => {})
        );
    }

    // Source D: TMDB /discover by thematic keywords (OR match, vote floor)
    if (keywordIds.length > 0) {
        const kwParams: Record<string, string | number | boolean> = {
            with_keywords: keywordIds.join("|"),
            sort_by: "popularity.desc",
            "vote_count.gte": minDiscoverVotes,
            page: 1,
        };
        if (genreList.length > 0) {
            kwParams.with_genres = genreList.slice(0, 2).join("|");
        }

        tasks.push(
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/discover/${mediaType}`, kwParams)
                .then((data) => {
                    (data.results || []).forEach((item, idx) =>
                        registerCandidate(pool, item, "discover_keywords", idx, targetId)
                    );
                })
                .catch(() => {})
        );
    }

    // Source E: Same director (movie) / creator (TV) via /person/:id combined credits
    if (creatorId) {
        tasks.push(
            fetchFromProxy<{ crew?: (RawTmdbCandidate & { job?: string; department?: string })[] }>(`/person/${creatorId}`)
                .then((data) => {
                    const credits = Array.isArray(data.crew) ? data.crew : [];
                    const filtered = credits
                        .filter((c) => {
                            if (c.media_type !== mediaType) return false;
                            if (mediaType === "movie") return c.job === "Director";
                            return c.job === "Creator" || c.department === "Writing" || c.job === "Executive Producer";
                        })
                        .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0))
                        .slice(0, 15);
                    filtered.forEach((item, idx) =>
                        registerCandidate(pool, item, "same_creator", idx, targetId)
                    );
                })
                .catch(() => {})
        );
    }

    // Source F: TMDB /similar as a low-weight secondary tie-breaker / backfill
    tasks.push(
        Promise.all([
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/${mediaType}/${id}/similar`, { page: 1 }),
            fetchFromProxy<{ results?: RawTmdbCandidate[] }>(`/${mediaType}/${id}/similar`, { page: 2 }).catch(() => ({ results: [] })),
        ])
            .then(([p1, p2]) => {
                const combined = [...(p1.results || []), ...(p2.results || [])];
                combined.forEach((item, idx) => registerCandidate(pool, item, "similar", idx, targetId));
            })
            .catch(() => {})
    );

    await Promise.all(tasks);

    // Step 3: Score, sort, and normalize
    const scored = Array.from(pool.values())
        .map((candidate) => ({
            candidate,
            score: scoreCandidate(candidate, sourceGenreIds, sourceLang, sourceYear, todayIso),
        }))
        .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return b.candidate.popularity - a.candidate.popularity;
        })
        .slice(0, cacheLimit);

    return scored.map(({ candidate }) => ({
        id: candidate.id,
        ...(mediaType === "movie"
            ? { title: candidate.title || candidate.name || "Untitled" }
            : { name: candidate.name || candidate.title || "Untitled" }),
        release_date: candidate.releaseDate,
        media_type: mediaType,
        poster_path: candidate.posterPath
            ? `https://image.tmdb.org/t/p/w500${candidate.posterPath}`
            : null,
    }));
}
