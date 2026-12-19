import { cache } from "react";

interface FetchParams {
    media_type: string;
    id: string;
}

const fetchContentDetails = cache(async (media_type: string, id: string) => {
    const backendUrl = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
    const res = await fetch(`${backendUrl}/content/${media_type}/${id}?v=3`, {
        next: {
            revalidate: 86400,
            tags: ["tmdb", "tmdb-details", `tmdb-details-${media_type}-${id}`],
        },
        signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
        throw new Error(`Failed to fetch content ${media_type}/${id} (${res.status})`);
    }

    const data = await res.json();
    return { data };
});

export default async function FetchComp({ media_type, id }: FetchParams) {
    return fetchContentDetails(media_type, id);
}
