export const POSTER_BLUR_DATA_URL =
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzQiIGhlaWdodD0iNTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjM0IiBoZWlnaHQ9IjUwIiBmaWxsPSIjMUIxRjJBIi8+PC9zdmc+";

export type TmdbPosterSize = "w185" | "w342" | "w500" | "w780" | "w1280";

export function getTmdbImageUrl(
    path?: string | null,
    size: TmdbPosterSize = "w500"
): string | null {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path;
    }
    const normalized = path.startsWith("/") ? path : `/${path}`;
    return `https://image.tmdb.org/t/p/${size}${normalized}`;
}

export function isTmdbUrl(src: string): boolean {
    return src.startsWith("https://image.tmdb.org/");
}
