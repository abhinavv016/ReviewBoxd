import { Request, Response, Router } from "express";
import { AiConfigurationError, AiServiceError, WatchSeedInput } from "../services/ai.service";
import {
    getTmdbGenres,
    recommendByGenre,
    recommendFromAskPrompt,
    recommendFromWatchHistory,
} from "../services/recommendation.service";

const router = Router();

function handleRouteError(res: Response, err: unknown, fallbackMessage: string) {
    if (err instanceof AiConfigurationError) {
        return res.status(503).json({ success: false, error: err.message });
    }
    if (err instanceof AiServiceError) {
        return res.status(502).json({ success: false, error: err.message });
    }
    console.error(fallbackMessage, err);
    return res.status(500).json({ success: false, error: fallbackMessage });
}

router.get("/genres", async (_req: Request, res: Response) => {
    try {
        const genres = await getTmdbGenres();
        return res.json({ success: true, genres });
    } catch (err) {
        return handleRouteError(res, err, "Failed to load TMDB genres");
    }
});

router.post("/watch-history", async (req: Request, res: Response) => {
    try {
        const body = req.body as {
            userId?: string;
            seeds?: WatchSeedInput[];
            excludeIds?: string[];
            refreshVariation?: number;
        };

        const userId = String(body.userId || "anonymous");
        const seeds = Array.isArray(body.seeds) ? body.seeds : [];
        const excludeIds = Array.isArray(body.excludeIds) ? body.excludeIds.map(String) : [];
        const refreshVariation = Number(body.refreshVariation) || 0;

        if (seeds.length === 0) {
            return res.json({ success: true, recommendations: [] });
        }

        const { recommendations } = await recommendFromWatchHistory({
            userId,
            seeds,
            excludeIds,
            refreshVariation,
        });

        return res.json({ success: true, recommendations });
    } catch (err) {
        return handleRouteError(res, err, "Failed to generate watch history recommendations");
    }
});

router.post("/genre", async (req: Request, res: Response) => {
    try {
        const body = req.body as {
            movieGenreIds?: number[];
            tvGenreIds?: number[];
            selectedGenreNames?: string[];
            mediaType?: "all" | "movie" | "tv";
            excludeIds?: string[];
            refreshVariation?: number;
        };

        const movieGenreIds = Array.isArray(body.movieGenreIds)
            ? body.movieGenreIds.map(Number).filter(Number.isFinite)
            : [];
        const tvGenreIds = Array.isArray(body.tvGenreIds)
            ? body.tvGenreIds.map(Number).filter(Number.isFinite)
            : [];
        const selectedGenreNames = Array.isArray(body.selectedGenreNames)
            ? body.selectedGenreNames.map(String)
            : [];
        const mediaType =
            body.mediaType === "movie" || body.mediaType === "tv" || body.mediaType === "all"
                ? body.mediaType
                : "all";
        const excludeIds = Array.isArray(body.excludeIds) ? body.excludeIds.map(String) : [];
        const refreshVariation = Number(body.refreshVariation) || 0;

        if (movieGenreIds.length === 0 && tvGenreIds.length === 0) {
            return res.status(400).json({
                success: false,
                error: "Please select at least one genre.",
            });
        }

        const { recommendations } = await recommendByGenre({
            movieGenreIds,
            tvGenreIds,
            selectedGenreNames,
            mediaType,
            excludeIds,
            refreshVariation,
        });

        return res.json({ success: true, recommendations });
    } catch (err) {
        return handleRouteError(res, err, "Failed to generate genre recommendations");
    }
});

router.post("/ask", async (req: Request, res: Response) => {
    try {
        const body = req.body as {
            prompt?: string;
            excludeIds?: string[];
            refreshVariation?: number;
        };

        const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
        if (!prompt) {
            return res.status(400).json({
                success: false,
                error: "Please enter a prompt describing what you want to watch.",
            });
        }

        const excludeIds = Array.isArray(body.excludeIds) ? body.excludeIds.map(String) : [];
        const refreshVariation = Number(body.refreshVariation) || 0;

        const { recommendations, interpretedFilters } = await recommendFromAskPrompt({
            prompt,
            excludeIds,
            refreshVariation,
        });

        return res.json({
            success: true,
            recommendations,
            interpretedFilters,
        });
    } catch (err) {
        return handleRouteError(res, err, "Failed to process Ask AI prompt");
    }
});

export default router;
