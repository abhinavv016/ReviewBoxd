import HomeClient from "../homePage/HomeClient";
import { getRecentReviews } from "@/lib/recentReviews";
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

async function fetchMediaList<T>(url: string, noStore = false): Promise<T[]> {
    try {
        const res = await fetch(url, noStore ? { cache: "no-store" } : { next: { revalidate: 300 } });
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

export default async function GuestHome() {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
    const [session, moviesData, tvData, upcomingMoviesData, upcomingTvData, recentReviewsFull] = await Promise.all([
        getServerSession(authOptions),
        fetchMediaList<MediaProps>(`${backendUrl}/movies/popular`),
        fetchMediaList<MediaProps>(`${backendUrl}/tv/popular`),
        fetchMediaList<UpcomingMediaItem>(`${backendUrl}/movies/upcoming`, true),
        fetchMediaList<UpcomingMediaItem>(`${backendUrl}/tv/upcoming`, true),
        getRecentReviews(),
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

    const recentReviewsSubset = recentReviewsFull.slice(0, 5).map((review) => ({
        id: review.media.id.toString(),
        title: review.media.title,
        posterPath: review.media.posterPath,
        mediaType: review.media.mediaType,
    }));
    return (
        <div className="flex justify-center">
            <div className="w-full max-w-[1440px]">

                <HomeClient
                    movies={movies}
                    tv={tv}
                    upcomingMovies={upcomingMovies}
                    upcomingTv={upcomingTv}
                    username={username}
                />
                <RecentReviews recentReviews={recentReviewsSubset} isLoggedIn={Boolean(session?.user)} />
            </div>
        </div>
    );
}