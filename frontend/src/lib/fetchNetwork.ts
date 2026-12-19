import { cache } from "react";
import { BackendRequestError, fetchBackendJson } from "./backendClient";

export interface NetworkInfo {
    id: number;
    name: string;
    headquarters: string | null;
    homepage: string | null;
    origin_country: string | null;
    logo_path: string | null;
}

export interface NetworkShowItem {
    id: number;
    media_type: "tv";
    title: string;
    poster_path: string | null;
    release_date: string | null;
    popularity: number;
    vote_average: number;
}

export interface NetworkShowsResponse {
    network: NetworkInfo;
    shows: NetworkShowItem[];
}

export const fetchNetworkShows = cache(
    async (id: string): Promise<NetworkShowsResponse | null> => {
        try {
            const data = await fetchBackendJson(
                `/network/${encodeURIComponent(id)}`,
                43200,
                `tmdb|tmdb-network|tmdb-network-${id}`
            );
            return data as NetworkShowsResponse;
        } catch (err) {
            if (err instanceof BackendRequestError && (err.status === 404 || err.status === 400)) {
                return null;
            }
            console.error(`Failed to fetch network ${id}:`, err);
            throw err;
        }
    }
);
