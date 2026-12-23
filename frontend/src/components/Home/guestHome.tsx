import HomeClient from "../homePage/HomeClient";
import { getRecentReviews } from "@/lib/recentReviews";
import { getCurrentlyWatching } from "@/lib/currentlyWatching";
import { fetchBackendList } from "@/lib/backendClient";
import RecentReviews from "../homePage/RecentReviews";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import type { UpcomingMediaItem } from "../homePage/UpcomingCard";

interface MediaProps {
    id: number;
    title: string;
    name?: string;
    poster_path: string | null;
    backdrop_path: string | null;
    media_type: string;
}

export default async function GuestHome() {
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
    const session = await getServerSession(authOptions);
    const [moviesData, tvData, upcomingMoviesData, upcomingTvData, recentReviewsFull, currentlyWatching] = await Promise.all([
        fetchBackendList<MediaProps>("/movies/popular", { revalidate: 21600, tags: ["tmdb", "tmdb-popular"] }),
        fetchBackendList<MediaProps>("/tv/popular", { revalidate: 21600, tags: ["tmdb", "tmdb-popular"] }),
        fetchBackendList<UpcomingMediaItem>("/movies/upcoming?v=2", { revalidate: 3600, tags: ["tmdb", "tmdb-upcoming"] }),
        fetchBackendList<UpcomingMediaItem>("/tv/upcoming", { revalidate: 3600, tags: ["tmdb", "tmdb-upcoming"] }),
        getRecentReviews(),
        session?.user?.id ? getCurrentlyWatching(session.user.id) : Promise.resolve([]),
    ]);

    const movies = moviesData.slice(0, 10);
    const tv = tvData.slice(0, 10);
    const upcomingMovies = upcomingMoviesData
        .filter((item) => Boolean(item.release_date) && (item.release_date as string) > today)
        .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)))
        .slice(0, 10);
    const upcomingTv = upcomingTvData
        .filter((item) => Boolean(item.release_date) && (item.release_date as string) > today)
        .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)))
        .slice(0, 10);
    const username = session?.user?.username || session?.user?.email?.split("@")[0] || null;

    const recentReviewsSubset = recentReviewsFull.slice(0, 6);
    return (
        <div className="flex justify-center">
            <div className="w-full max-w-[1440px]">

                <HomeClient
                    movies={movies}
                    tv={tv}
                    upcomingMovies={upcomingMovies}
                    upcomingTv={upcomingTv}
                    username={username}
                    currentlyWatching={currentlyWatching}
                />
                <RecentReviews recentReviews={recentReviewsSubset} isLoggedIn={Boolean(session?.user)} />
            </div>
        </div>
    );
}