import { cache } from "react";
import { fetchBackendJson } from "./backendClient";

export interface Content {
    id: number;
    title: string;
    release_date: string;
    poster_path: string | null;
    popularity: number;
    overview: string;
    media_type: string;
}

export const fetchContent = cache(async (query: string): Promise<Content[]> => {
    try {
        const data = await fetchBackendJson(
            `/search?q=${encodeURIComponent(query)}`,
            600,
            "tmdb|tmdb-search"
        );
        return Array.isArray(data) ? (data as Content[]) : [];
    } catch (err) {
        console.error("Error fetching search results:", err);
        throw new Error("Failed to fetch movies");
    }
});
