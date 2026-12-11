import TopPopularPage from "@/components/popular/TopPopularPage";

export const dynamic = "force-dynamic";

export default function PopularMoviesPage() {
    return (
        <TopPopularPage
            heading="TOP 50 POPULAR MOVIES THIS WEEK"
            mediaType="movie"
            endpoint="/movies/popular?limit=50"
        />
    );
}
