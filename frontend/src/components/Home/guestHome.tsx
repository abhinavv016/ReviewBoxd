import axios from "axios";
import HomeClient from "../homePage/HomeClient";
import { getRecentReviews } from "@/lib/recentReviews";
import RecentReviews from "../homePage/RecentReviews";

interface MediaProps {
    id: number;
    title: string;
    name?: string;
    poster_path: string | null;
    backdrop_path: string | null;
    media_type: string;
}

export default async function GuestHome() {
    const moviesRes = await axios.get<MediaProps[]>("http://localhost:4000/movies/popular");
    const tvRes = await axios.get<MediaProps[]>("http://localhost:4000/tv/popular");

    const movies = moviesRes.data.slice(0, 5);
    const tv = tvRes.data.slice(0, 5);

    const recentReviewsFull = await getRecentReviews();
    const recentReviewsSubset = recentReviewsFull.slice(0, 5).map((review) => ({
        id: review.media.id.toString(),
        title: review.media.title,
        posterPath: review.media.posterPath,
    }));
    return (
        <div className="flex justify-center">
            <div className="w-full max-w-[1440px]">

                <HomeClient movies={movies} tv={tv} />
                <RecentReviews recentReviews={recentReviewsSubset} />
            </div>
        </div>
    );
}