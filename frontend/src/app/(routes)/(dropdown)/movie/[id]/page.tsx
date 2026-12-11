import WatchedMediaPage from "@/components/watched/WatchedMediaPage";

interface MovieWatchedProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string }>;
}

export default async function WatchedMovies({ params, searchParams }: MovieWatchedProps) {
    const [{ id }, { page }] = await Promise.all([params, searchParams]);

    return (
        <WatchedMediaPage
            usernameParam={id}
            pageParam={page}
            mediaType="movie"
            heading="WATCHED MOVIES"
            emptyText="No watched movies yet."
            unitLabel="movies"
            basePath="/movie"
        />
    );
}
