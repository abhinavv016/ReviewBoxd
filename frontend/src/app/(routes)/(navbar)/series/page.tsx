import CatalogGridPage from "@/components/catalog/CatalogGridPage";

export default async function SeriesPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>;
}) {
    const resolved = await searchParams;
    const rawPage = Number(resolved.page);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

    return (
        <CatalogGridPage
            title="SERIES"
            mediaType="tv"
            endpointPrefix="/series/page"
            basePath="/series"
            page={page}
        />
    );
}
