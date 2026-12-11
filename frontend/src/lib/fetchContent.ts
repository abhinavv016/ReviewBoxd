export interface Content {
    id: number;
    title: string;
    release_date: string;
    poster_path: string | null;
    popularity: number;
    overview: string;
    media_type: string;
}

export async function fetchContent(query: string): Promise<Content[]> {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    try {
        const res = await fetch(`${backendUrl}/search?q=${encodeURIComponent(query)}`, {
            next: { revalidate: 120 },
        });
        if (!res.ok) {
            throw new Error(`Search failed (${res.status})`);
        }
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.error("Error fetching search results:", err);
        throw new Error("Failed to fetch movies");
    }
}
