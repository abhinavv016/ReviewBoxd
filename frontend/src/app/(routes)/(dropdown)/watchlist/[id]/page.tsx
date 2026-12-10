"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Media, useWatchlistStore } from "@/app/store/useWatchlistStore";
import { Spinner } from "@/components/ui/shadcn-io/spinner";
import Activity from "@/components/profileDropdown/ActivityBar";

export default function WatchlistGrid() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const { watchlist, setWatchlist, activeTab, setActiveTab } = useWatchlistStore();
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const limit = 14;

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/");
        }
    }, [status, router]);

    useEffect(() => {
        if (!session?.user?.id) return;

        fetch(`/api/watchlist?userId=${session.user.id}`)
            .then((res) => res.json())
            .then((data) => {
                const mediaList: Media[] = data.watchlist?.map((item: any) => ({
                    id: item.media.id,
                    title: item.media.title,
                    posterPath: item.media.posterPath,
                    mediaType: item.mediaType,
                })) || [];
                setWatchlist(mediaList);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [session, setWatchlist]);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Spinner variant="infinite" className="w-8 h-8 text-white" />
            </div>
        );
    }

    const filteredList = watchlist.filter(
        (media) => media.mediaType === activeTab
    );

    const skip = (page - 1) * limit;
    const paginatedList = filteredList.slice(skip, skip + limit);
    const totalPages = Math.ceil(filteredList.length / limit) || 1;
    const hasNextPage = skip + limit < filteredList.length;
    const hasPrevPage = page > 1;

    const handleTabChange = (tab: "movie" | "tv") => {
        setActiveTab(tab);
        setPage(1);
    };

    return (
        <div className="w-full pb-16">
            <Activity />

            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 mt-6">
                {/* Media Type Toggle */}
                <div className="flex justify-center mb-6">
                    <div className="inline-flex rounded-md shadow-sm border border-white/20 p-1 bg-slate-900/60">
                        <button
                            type="button"
                            onClick={() => handleTabChange("movie")}
                            className={`px-4 sm:px-6 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                activeTab === "movie"
                                    ? "bg-green-600 text-white shadow"
                                    : "text-slate-400 hover:text-white"
                            }`}
                        >
                            Movies
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange("tv")}
                            className={`px-4 sm:px-6 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                activeTab === "tv"
                                    ? "bg-blue-600 text-white shadow"
                                    : "text-slate-400 hover:text-white"
                            }`}
                        >
                            TV Shows
                        </button>
                    </div>
                </div>

                {/* Section Header */}
                <div className="flex flex-col text-white">
                    <div className="flex justify-between items-center text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>YOU WANT TO WATCH THESE {activeTab === "movie" ? "MOVIES" : "SERIES"}</span>
                        <span>{filteredList.length} total</span>
                    </div>
                    <div className="h-px w-full bg-[#99A9BB]/30 mt-2"></div>

                    {paginatedList.length > 0 ? (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4 mt-6">
                                {paginatedList.map((media) => (
                                    <Link key={media.id} href={`/content/${activeTab}/${media.id}`}>
                                        <div className="w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer transition-transform hover:scale-105">
                                            {media.posterPath ? (
                                                <img
                                                    src={`https://image.tmdb.org/t/p/w500${media.posterPath}`}
                                                    alt={media.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-slate-400">
                                                    {media.title}
                                                </div>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            {/* Pagination Info */}
                            <div className="flex justify-center items-center mt-8 text-xs sm:text-sm text-[#8898A9]">
                                <span>Page {page} of {totalPages}</span>
                                <span className="mx-2">•</span>
                                <span>{filteredList.length} total {activeTab === "movie" ? "movies" : "shows"}</span>
                            </div>
                        </>
                    ) : (
                        <p className="text-slate-400 text-center py-12 text-sm sm:text-base">
                            No {activeTab === "movie" ? "movies" : "TV shows"} in your watchlist.
                        </p>
                    )}
                </div>

                {/* Pagination Buttons */}
                {paginatedList.length > 0 && totalPages > 1 && (
                    <div className="flex justify-between items-center mt-6">
                        <button
                            type="button"
                            onClick={() => setPage(page - 1)}
                            disabled={!hasPrevPage}
                            className={`bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </button>

                        <span className="text-xs sm:text-sm text-slate-400">
                            Page {page} of {totalPages}
                        </span>

                        <button
                            type="button"
                            onClick={() => setPage(page + 1)}
                            disabled={!hasNextPage}
                            className={`bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition ${
                                !hasNextPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}