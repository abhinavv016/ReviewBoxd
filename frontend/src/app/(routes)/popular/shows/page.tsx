import TopPopularPage from "@/components/popular/TopPopularPage";

export const dynamic = "force-dynamic";

export default function PopularShowsPage() {
    return (
        <TopPopularPage
            heading="TOP 50 POPULAR TV SERIES THIS WEEK"
            mediaType="tv"
            endpoint="/tv/popular?limit=50"
        />
    );
}
