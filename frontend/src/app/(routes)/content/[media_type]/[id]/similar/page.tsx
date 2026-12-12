import MediaPosterGrid from "@/components/popular/MediaPosterGrid";
import fetchComp from "@/lib/fetchDetails";
import { fetchSimilarMedia } from "@/lib/fetchSimilar";
import { notFound } from "next/navigation";

export const revalidate = 43200;
export const dynamicParams = true;

export function generateStaticParams() {
    return [];
}

export default async function SimilarContentPage({
    params,
}: {
    params: Promise<{ media_type: string; id: string }>;
}) {
    const { media_type, id } = await params;

    if (media_type !== "movie" && media_type !== "tv") {
        notFound();
    }

    const [detailsRes, similarItems] = await Promise.all([
        fetchComp({ media_type, id }),
        fetchSimilarMedia(media_type, id, 40, 43200),
    ]);

    const content = detailsRes.data?.details || {};
    const title = content.title || content.name || "this title";
    const heading =
        media_type === "movie"
            ? `MOVIES SIMILAR TO ${title}`
            : `TV SHOWS SIMILAR TO ${title}`;

    return (
        <MediaPosterGrid
            heading={heading}
            mediaType={media_type}
            items={similarItems}
            backHref={`/content/${media_type}/${id}`}
            backLabel={`← Back to ${title}`}
            emptyMessage={`No similar ${media_type === "movie" ? "movies" : "TV shows"} found for ${title}.`}
        />
    );
}
