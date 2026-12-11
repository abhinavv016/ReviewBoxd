export interface SimilarMediaItem {
    id: number;
    title?: string;
    name?: string;
    release_date: string | null;
    media_type: "movie" | "tv";
    poster_path: string | null;
}

export async function fetchSimilarMedia(
    mediaType: string,
    id: string,
    limit = 20
): Promise<SimilarMediaItem[]> {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    try {
        const res = await fetch(
            `${backendUrl}/content/${mediaType}/${id}/similar?limit=${limit}`,
            { next: { revalidate: 300 } }
        );
        if (!res.ok) {
            console.warn(`Failed to fetch similar media (${res.status})`);
            return [];
        }
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.warn(
            "Failed to fetch similar media:",
            err instanceof Error ? err.message : String(err)
        );
        return [];
    }
}
