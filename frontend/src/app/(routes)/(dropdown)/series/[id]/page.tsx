import WatchedMediaPage from "@/components/watched/WatchedMediaPage";

interface SeriesWatchedProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string }>;
}

export default async function WatchedSeries({ params, searchParams }: SeriesWatchedProps) {
    const [{ id }, { page }] = await Promise.all([params, searchParams]);

    return (
        <WatchedMediaPage
            usernameParam={id}
            pageParam={page}
            mediaType="tv"
            heading="WATCHED SERIES"
            emptyText="No watched series yet."
            unitLabel="series"
            basePath="/series"
        />
    );
}
