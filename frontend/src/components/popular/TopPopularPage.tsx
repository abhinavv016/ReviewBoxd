import MediaPosterGrid, { PosterGridItem } from "./MediaPosterGrid";
import { fetchBackendList } from "@/lib/backendClient";

interface TopPopularPageProps {
    heading: string;
    mediaType: "movie" | "tv";
    endpoint: string;
}

export default async function TopPopularPage({ heading, mediaType, endpoint }: TopPopularPageProps) {
    const items = await fetchBackendList<PosterGridItem>(endpoint, {
        revalidate: 21600,
        tags: ["tmdb", "tmdb-popular"],
    });

    return (
        <MediaPosterGrid
            heading={heading}
            mediaType={mediaType}
            items={items}
            showRank
        />
    );
}
