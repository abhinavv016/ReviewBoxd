import path from "node:path";
import axios from "axios";
import dotenv from "dotenv";

export interface TmdbGenre {
    id: number;
    name: string;
}

export interface CandidateSummary {
    tmdbId: number;
    mediaType: "movie" | "tv";
    title: string;
    year: string;
    rating: number;
    genreNames: string[];
    overview: string;
}

export interface WatchSeedInput {
    id: string;
    title: string;
    mediaType: "movie" | "tv";
    rating: number;
}

export interface ExtractedAskFilters {
    mediaType: "all" | "movie" | "tv";
    genreNames: string[];
    yearFrom: number | null;
    yearTo: number | null;
    similarTitles: string[];
    searchKeywords: string[];
    count: number;
    underrated: boolean;
    toneOrThemes: string;
}

export interface AiRankedPick {
    tmdbId: number;
    mediaType: "movie" | "tv";
    reason: string;
}

export class AiConfigurationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AiConfigurationError";
    }
}

export class AiServiceError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AiServiceError";
    }
}

const GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-flash-latest",
] as const;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function loadBackendEnv(override = false) {
    dotenv.config({ path: path.resolve(__dirname, "../../.env"), override });
}

function getGeminiApiKey(forceReload = false): string {
    if (forceReload || !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
        loadBackendEnv(true);
    }
    const key = (process.env.GEMINI_API_KEY || "").trim();
    if (!key || key === "YOUR_GEMINI_API_KEY_HERE") {
        throw new AiConfigurationError(
            "GEMINI_API_KEY is not configured. Add a valid Gemini API key in backend/.env to enable Ask AI."
        );
    }
    return key;
}

function stripJsonFences(text: string): string {
    const trimmed = text.trim();
    if (trimmed.startsWith("```")) {
        return trimmed
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();
    }
    return trimmed;
}

async function generateStructuredJson<T>(
    systemInstruction: string,
    userPrompt: string,
    temperature = 0.4
): Promise<T> {
    let apiKey = getGeminiApiKey();
    let lastError: unknown = null;

    for (const model of GEMINI_MODELS) {
        try {
            const response = await axios.post(
                `${GEMINI_API_BASE}/${model}:generateContent`,
                {
                    systemInstruction: {
                        parts: [{ text: systemInstruction }],
                    },
                    contents: [
                        {
                            role: "user",
                            parts: [{ text: userPrompt }],
                        },
                    ],
                    generationConfig: {
                        responseMimeType: "application/json",
                        temperature,
                    },
                },
                {
                    params: { key: apiKey },
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apiKey,
                    },
                    timeout: 25000,
                }
            );

            const rawText: string | undefined =
                response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!rawText) {
                throw new AiServiceError("Empty response received from Gemini API.");
            }

            const cleaned = stripJsonFences(rawText);
            return JSON.parse(cleaned) as T;
        } catch (err: unknown) {
            if (err instanceof AiConfigurationError) {
                throw err;
            }
            if (axios.isAxiosError(err)) {
                const status = err.response?.status;
                const apiMessage =
                    (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message ||
                    err.message;

                if (status === 404 || status === 400 || status === 503) {
                    lastError = new AiServiceError(`Gemini model ${model} unavailable (${status}): ${apiMessage}`);
                    continue;
                }
                if (status === 401 || status === 403) {
                    // Check if .env was updated on disk while server stayed running
                    const reloaded = getGeminiApiKey(true);
                    if (reloaded !== apiKey) {
                        apiKey = reloaded;
                        lastError = new AiServiceError("Retrying with reloaded GEMINI_API_KEY.");
                        continue;
                    }
                    throw new AiConfigurationError(
                        `Gemini API authentication failed (${status}): ${apiMessage}`
                    );
                }
                if (status === 429) {
                    throw new AiServiceError("Gemini API rate limit reached. Please try again in a moment.");
                }
                lastError = new AiServiceError(`Gemini API request failed: ${apiMessage}`);
                continue;
            }
            lastError = err;
        }
    }

    if (lastError instanceof Error) {
        throw lastError;
    }
    throw new AiServiceError("Failed to generate AI recommendations.");
}

export async function extractAskFilters(
    prompt: string,
    availableGenres: { movie: TmdbGenre[]; tv: TmdbGenre[] }
): Promise<ExtractedAskFilters> {
    const movieGenreList = availableGenres.movie.map((g) => g.name).join(", ");
    const tvGenreList = availableGenres.tv.map((g) => g.name).join(", ");

    const systemInstruction = `You are a cinema filter parser for Reviewboxd.
Extract structured TMDB search/discovery parameters from the user's natural-language movie or TV series request.
Return ONLY valid JSON matching this schema:
{
  "mediaType": "all" | "movie" | "tv",
  "genreNames": string[],
  "yearFrom": number | null,
  "yearTo": number | null,
  "similarTitles": string[],
  "searchKeywords": string[],
  "count": number,
  "underrated": boolean,
  "toneOrThemes": string
}
Rules:
- Map genreNames ONLY to closest valid TMDB genres from:
  Movies: [${movieGenreList}]
  TV: [${tvGenreList}]
- If the user asks for movies only -> "movie". TV series/shows only -> "tv". Both or unspecified -> "all".
- If user asks for a number of recommendations (e.g. "10 movies", "suggest 15"), set count to that number clamped between 1 and 30. If not specified, set count to 20.
- Extract any reference titles (e.g. "Interstellar", "Dark", "Breaking Bad") into similarTitles.
- Extract up to 3 concise search keywords (2-3 words max each) when helpful for finding niche/underrated/thematic titles on TMDB.
- Interpret relative date expressions: e.g. "after 2015" -> yearFrom: 2016, "90s" -> yearFrom: 1990, yearTo: 1999.`;

    try {
        const parsed = await generateStructuredJson<Partial<ExtractedAskFilters>>(
            systemInstruction,
            `User request: "${prompt}"`,
            0.2
        );

        const mediaType =
            parsed.mediaType === "movie" || parsed.mediaType === "tv" || parsed.mediaType === "all"
                ? parsed.mediaType
                : "all";

        const rawCount = Number(parsed.count);
        const count =
            Number.isFinite(rawCount) && rawCount >= 1
                ? Math.min(Math.round(rawCount), 30)
                : 20;

        return {
            mediaType,
            genreNames: Array.isArray(parsed.genreNames)
                ? parsed.genreNames.filter((g): g is string => typeof g === "string").slice(0, 5)
                : [],
            yearFrom: typeof parsed.yearFrom === "number" && parsed.yearFrom > 1900 ? parsed.yearFrom : null,
            yearTo: typeof parsed.yearTo === "number" && parsed.yearTo > 1900 ? parsed.yearTo : null,
            similarTitles: Array.isArray(parsed.similarTitles)
                ? parsed.similarTitles.filter((t): t is string => typeof t === "string" && t.trim().length > 0).slice(0, 4)
                : [],
            searchKeywords: Array.isArray(parsed.searchKeywords)
                ? parsed.searchKeywords.filter((k): k is string => typeof k === "string" && k.trim().length > 0).slice(0, 4)
                : [],
            count,
            underrated: Boolean(parsed.underrated),
            toneOrThemes: typeof parsed.toneOrThemes === "string" ? parsed.toneOrThemes : prompt,
        };
    } catch (err) {
        if (err instanceof AiConfigurationError || err instanceof AiServiceError) {
            throw err;
        }
        return {
            mediaType: "all",
            genreNames: [],
            yearFrom: null,
            yearTo: null,
            similarTitles: [],
            searchKeywords: [],
            count: 20,
            underrated: false,
            toneOrThemes: prompt,
        };
    }
}

export interface RankCandidatesParams {
    mode: "watch-history" | "genre" | "ask";
    candidates: CandidateSummary[];
    desiredCount: number;
    watchSeeds?: WatchSeedInput[];
    selectedGenreNames?: string[];
    mediaTypePreference?: "all" | "movie" | "tv";
    userPrompt?: string;
    refreshVariation?: number;
}

interface RawAiRecommendationResponse {
    recommendations?: Array<{
        tmdbId?: number | string;
        mediaType?: string;
        reason?: string;
    }>;
}

export async function rankAndExplainCandidates(
    params: RankCandidatesParams
): Promise<AiRankedPick[]> {
    const {
        mode,
        candidates,
        desiredCount,
        watchSeeds = [],
        selectedGenreNames = [],
        mediaTypePreference = "all",
        userPrompt = "",
        refreshVariation = 0,
    } = params;

    if (candidates.length === 0) {
        return [];
    }

    const compactCandidates = candidates.map((c) => ({
        tmdbId: c.tmdbId,
        mediaType: c.mediaType,
        title: c.title,
        year: c.year,
        rating: c.rating,
        genres: c.genreNames,
        overview: c.overview.slice(0, 180),
    }));

    let contextSection = "";
    if (mode === "watch-history") {
        const seedLines = watchSeeds
            .map((s) => `- ${s.title} (${s.mediaType === "movie" ? "Movie" : "TV Series"}, rated ${s.rating}/5)`)
            .join("\n");
        contextSection = `Mode: Watch History Personalization.
User's recent highly-rated (>3 stars) titles:
${seedLines}
Select BOTH strong movies and TV series from the candidates (if both are present in candidates) so the user can filter between All, Movies, and Series seamlessly.`;
    } else if (mode === "genre") {
        contextSection = `Mode: Multi-Genre Exploration.
Selected Genres: ${selectedGenreNames.join(", ") || "Varied"}
Requested Content Type: ${mediaTypePreference}
Prioritize titles that combine MULTIPLE selected genres (ideally all or most of them), explain how each pick blends those genres, and include a balanced mix of movies and TV series if Requested Content Type is "all".`;
    } else {
        contextSection = `Mode: Natural Language Ask AI.
User Request: "${userPrompt}"
Requested Content Type: ${mediaTypePreference}`;
    }

    const variationNote =
        refreshVariation > 0
            ? `\nRefresh Variation #${refreshVariation}: Prioritize strong alternative/fresh picks and varied ordering from the candidate pool while maintaining high relevance.`
            : "";

    const systemInstruction = `You are Reviewboxd's expert film & TV curator AI.
Your job is to select and rank the best ${desiredCount} candidates strictly from the provided TMDB candidate list and write a concise, insightful 1-sentence reason for each pick.

CRITICAL RULES:
1. ONLY select items whose exact (tmdbId, mediaType) pair exists in the provided candidates array.
2. NEVER invent, guess, or alter tmdbId, mediaType, titles, or facts.
3. Return between ${Math.min(desiredCount, candidates.length)} and ${Math.min(desiredCount, candidates.length)} unique items (never duplicate tmdbId+mediaType).
4. Each "reason" must be 12–28 words, specific to the candidate and why it matches the user's taste/request (no generic filler like "Great movie").
5. Return ONLY valid JSON matching:
{
  "recommendations": [
    { "tmdbId": 157336, "mediaType": "movie", "reason": "..." }
  ]
}`;

    const userMessage = `${contextSection}${variationNote}

Target Count: ${Math.min(desiredCount, candidates.length)}

Candidates JSON:
${JSON.stringify(compactCandidates)}`;

    const temperature = refreshVariation > 0 ? 0.72 : 0.45;
    const raw = await generateStructuredJson<RawAiRecommendationResponse>(
        systemInstruction,
        userMessage,
        temperature
    );

    const allowedKeys = new Set(candidates.map((c) => `${c.mediaType}:${c.tmdbId}`));
    const seen = new Set<string>();
    const validated: AiRankedPick[] = [];

    for (const rec of raw.recommendations || []) {
        const tmdbId = Number(rec.tmdbId);
        const mediaType = rec.mediaType === "movie" || rec.mediaType === "tv" ? rec.mediaType : null;
        if (!Number.isFinite(tmdbId) || !mediaType) continue;

        const key = `${mediaType}:${tmdbId}`;
        if (!allowedKeys.has(key) || seen.has(key)) continue;

        seen.add(key);
        validated.push({
            tmdbId,
            mediaType,
            reason:
                typeof rec.reason === "string" && rec.reason.trim().length > 0
                    ? rec.reason.trim()
                    : "Selected to match your cinema preferences.",
        });
    }

    return validated;
}
