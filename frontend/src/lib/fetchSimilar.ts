import { cache } from "react";
import { fetchBackendList } from "./backendClient";

export interface SimilarMediaItem {
    id: number;
    title?: string;
    name?: string;
    release_date: string | null;
    media_type: "movie" | "tv";
    poster_path: string | null;
}

export const fetchSimilarMedia = cache(
    async (
        mediaType: string,
        id: string,
        limit = 20,
        revalidateSeconds = 43200
    ): Promise<SimilarMediaItem[]> => {
        return fetchBackendList<SimilarMediaItem>(
            `/content/${mediaType}/${id}/similar?limit=${limit}&v=2`,
            {
                revalidate: revalidateSeconds,
                tags: ["tmdb", "tmdb-similar", `tmdb-similar-${mediaType}-${id}`],
            }
        );
    }
);
