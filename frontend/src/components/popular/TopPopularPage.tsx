import MediaPosterGrid, { PosterGridItem } from "./MediaPosterGrid";

interface TopPopularPageProps {
    heading: string;
    mediaType: "movie" | "tv";
    endpoint: string;
}

async function fetchTopPopular(endpoint: string): Promise<PosterGridItem[]> {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    try {
        const res = await fetch(`${backendUrl}${endpoint}`, {
            next: { revalidate: 300 },
        });
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

export default async function TopPopularPage({ heading, mediaType, endpoint }: TopPopularPageProps) {
    const items = await fetchTopPopular(endpoint);

    return (
        <MediaPosterGrid
            heading={heading}
            mediaType={mediaType}
            items={items}
            showRank
        />
    );
}
