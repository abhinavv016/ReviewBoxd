import { cache } from "react";
import { fetchBackendJson } from "./backendClient";

export interface Content {
    id: number;
    title: string;
    release_date: string | null;
    poster_path: string | null;
    popularity: number;
    overview: string;
    media_type: "movie" | "tv" | "person" | string;
    profile_path?: string | null;
    known_for_department?: string | null;
    role?: "actor" | "director" | "crew";
    known_for?: string[];
    credit_count?: number;
}

export const fetchContent = cache(async (query: string): Promise<Content[]> => {
    try {
        const data = await fetchBackendJson(
            `/search?q=${encodeURIComponent(query)}&v=3`,
            600,
            "tmdb|tmdb-search"
        );
        return Array.isArray(data) ? (data as Content[]) : [];
    } catch (err) {
        console.error("Error fetching search results:", err);
        throw new Error("Failed to fetch movies");
    }
});
