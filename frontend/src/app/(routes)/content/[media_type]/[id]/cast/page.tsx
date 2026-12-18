import { notFound } from "next/navigation";
import Cast from "@/components/contentPage/castComp";
import CreditsGridPage from "@/components/contentPage/CreditsGridPage";
import fetchComp from "@/lib/fetchDetails";

export const revalidate = 43200;
export const dynamicParams = true;

export function generateStaticParams() {
    return [];
}

export default async function CastPage({
    params,
}: {
    params: Promise<{ media_type: string; id: string }>;
}) {
    const { media_type, id } = await params;
    if (media_type !== "movie" && media_type !== "tv") {
        notFound();
    }

    const [detailsRes, cast] = await Promise.all([
        fetchComp({ media_type, id }),
        Cast({ params: { media_type, id } }),
    ]);

    const content = detailsRes.data?.details || {};
    const title = content.title || content.name || "Unknown Title";

    return (
        <CreditsGridPage
            mediaType={media_type}
            id={id}
            title={title}
            roleType="actor"
            items={cast}
        />
    );
}
