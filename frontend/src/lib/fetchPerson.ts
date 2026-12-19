import { cache } from "react";
import { BackendRequestError, fetchBackendJson } from "./backendClient";

export type PersonRole = "director" | "actor" | "crew";

export interface PersonProfile {
    id: number;
    name: string;
    biography: string;
    birthday: string | null;
    deathday: string | null;
    place_of_birth: string | null;
    profile_path: string | null;
    known_for_department: string | null;
}

export interface PersonCreditItem {
    id: number;
    media_type: "movie" | "tv";
    title: string;
    poster_path: string | null;
    release_date: string | null;
    popularity: number;
    vote_average: number;
    role_detail: string | null;
}

export interface PersonFilmographyResponse {
    person: PersonProfile;
    role: PersonRole;
    credits: PersonCreditItem[];
}

export const fetchPersonFilmography = cache(
    async (
        id: string,
        role: PersonRole = "actor"
    ): Promise<PersonFilmographyResponse | null> => {
        try {
            const data = await fetchBackendJson(
                `/person/${encodeURIComponent(id)}?role=${role}`,
                43200,
                `tmdb|tmdb-person|tmdb-person-${id}`
            );
            return data as PersonFilmographyResponse;
        } catch (err) {
            if (err instanceof BackendRequestError && (err.status === 404 || err.status === 400)) {
                return null;
            }
            console.error(`Failed to fetch person ${role}/${id}:`, err);
            throw err;
        }
    }
);
