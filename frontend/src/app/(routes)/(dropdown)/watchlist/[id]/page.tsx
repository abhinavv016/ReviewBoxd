"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Media, useWatchlistStore } from "@/app/store/useWatchlistStore";
import { CinemaLoader } from "@/components/ui/CinemaLoader";
import Activity from "@/components/profileDropdown/ActivityBar";

export default function WatchlistGrid() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const { watchlist, setWatchlist, activeTab, setActiveTab } = useWatchlistStore();
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const limit = 40;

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
            <div className="w-full pb-16">
                <Activity />
                <CinemaLoader compact />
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

            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6">
                {/* Media Type Toggle */}
                <div className="flex justify-center mb-6">
                    <div className="inline-flex rounded-md shadow-sm border border-[#D4AF37]/25 p-1 bg-[#14171F]/90">
                        <button
                            type="button"
                            onClick={() => handleTabChange("movie")}
                            className={`px-4 sm:px-6 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                activeTab === "movie"
                                    ? "bg-[#D4AF37] text-[#0A0B0F] shadow"
                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                            }`}
                        >
                            Movies
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTabChange("tv")}
                            className={`px-4 sm:px-6 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                activeTab === "tv"
                                    ? "bg-[#D4AF37] text-[#0A0B0F] shadow"
                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                            }`}
                        >
                            TV Shows
                        </button>
                    </div>
                </div>

                {/* Section Header */}
                <div className="flex flex-col text-[#F5F2EB]">
                    <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>YOU WANT TO WATCH THESE {activeTab === "movie" ? "MOVIES" : "SERIES"}</span>
                        <span>{filteredList.length} total</span>
                    </div>
                    <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>

                    {paginatedList.length > 0 ? (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3 mt-6">
                                {paginatedList.map((media) => (
                                    <Link key={media.id} href={`/content/${activeTab}/${media.id}`}>
                                        <div className="w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-transform hover:scale-105">
                                            {media.posterPath ? (
                                                <img
                                                    src={
                                                        media.posterPath.startsWith("http")
                                                            ? media.posterPath
                                                            : `https://image.tmdb.org/t/p/w500${media.posterPath}`
                                                    }
                                                    alt={media.title}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                                    {media.title}
                                                </div>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            {/* Pagination Info */}
                            <div className="flex justify-center items-center mt-8 text-xs sm:text-sm text-[#A19B8F]">
                                <span>Page {page} of {totalPages}</span>
                                <span className="mx-2">•</span>
                                <span>{filteredList.length} total {activeTab === "movie" ? "movies" : "shows"}</span>
                            </div>
                        </>
                    ) : (
                        <p className="text-[#A19B8F] text-center py-12 text-sm sm:text-base">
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
                            className={`bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </button>

                        <span className="text-xs sm:text-sm text-[#A19B8F]">
                            Page {page} of {totalPages}
                        </span>

                        <button
                            type="button"
                            onClick={() => setPage(page + 1)}
                            disabled={!hasNextPage}
                            className={`bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition ${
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