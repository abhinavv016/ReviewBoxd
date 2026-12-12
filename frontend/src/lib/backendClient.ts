import { cache } from "react";

export interface BackendFetchOptions {
    revalidate?: number;
    tags?: string[];
    timeoutMs?: number;
}

const fetchBackendJsonUncached = async (
    path: string,
    revalidate = 3600,
    tagsKey = "tmdb",
    timeoutMs = 8000
): Promise<unknown> => {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    const tags = tagsKey ? tagsKey.split("|").filter(Boolean) : ["tmdb"];

    const res = await fetch(`${backendUrl}${path}`, {
        next: { revalidate, tags },
        signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
        throw new Error(`Backend request failed for ${path} (${res.status})`);
    }

    return res.json();
};

/**
 * Per-request deduplication via React cache() layered on top of
 * persistent cross-request Next.js Data Cache (revalidate + tags).
 */
export const fetchBackendJson = cache(fetchBackendJsonUncached);

export async function fetchBackendList<T>(
    path: string,
    options: BackendFetchOptions = {}
): Promise<T[]> {
    const { revalidate = 3600, tags = ["tmdb"], timeoutMs = 8000 } = options;
    try {
        const data = await fetchBackendJson(path, revalidate, tags.join("|"), timeoutMs);
        return Array.isArray(data) ? (data as T[]) : [];
    } catch {
        return [];
    }
}
