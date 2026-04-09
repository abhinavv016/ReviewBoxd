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
                }));
                setWatchlist(mediaList);
            })
            .finally(() => setLoading(false));
    }, [session, setWatchlist]);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-black-600/90">
                <Spinner variant="infinite" />
            </div>
        );
    }

    const filteredList = watchlist.filter(
        (media) => media.mediaType === activeTab
    );

    const skip = (page - 1) * limit;
    const paginatedList = filteredList.slice(skip, skip + limit);
    const totalPages = Math.ceil(filteredList.length / limit);
    const hasNextPage = skip + limit < filteredList.length;
    const hasPrevPage = page > 1;

    const handleTabChange = (tab: "movie" | "tv") => {
        setActiveTab(tab);
        setPage(1);
    };

    return (
        <>
            <Activity />
            <div className="flex justify-center mt-6 mb-4">
                <button
                    onClick={() => handleTabChange("movie")}
                    className={` capitalize ${activeTab === "movie"
                        ? "px-2 text-2xl w-40 h-10 border-2 border-gray-400 rounded-l-md bg-green-600 text-[#000000]"
                        : "text-gray-400 px-2 text-2xl w-40 h-10 border-2 border-gray-400 rounded-l-md bg-green-400/60 hover:text-[#dde5ee]"
                        }`}
                >
                    Movies
                </button>
                <button
                    onClick={() => handleTabChange("tv")}
                    className={` capitalize ${activeTab === "tv"
                        ? "px-2 text-2xl w-40 h-10 border-2 border-gray-400 rounded-r-md bg-blue-600 text-[#000000]"
                        : "text-gray-400 px-2 text-2xl w-40 h-10 border-2 border-gray-400 rounded-r-md bg-blue-400/60 hover:text-[#dde5ee]"
                        }`}
                >
                    Tv Shows
                </button>
            </div>

            <div className="flex flex-col px-75 text-white mt-10">
                <div className="text-[#8898A9]">
                    YOU WANT TO WATCH THESE {activeTab === "movie" ? "MOVIES" : "SERIES"}
                </div>
                <div className="h-px w-full max-w-6xl bg-[#99A9BB]"></div>
            
                {paginatedList.length > 0 ? (
                    <>
                        <div className="grid justify-center grid-cols-7 gap-3 mt-3">
                            {paginatedList?.map((media) => (
                                <Link key={media.id} href={`/content/${activeTab}/${media.id}`}>
                                    <div
                                        key={media.id}
                                        className="cursor-pointer bg-gray-700 w-full h-full rounded-md border-2 hover:border-[#04AB1D] overflow-hidden"
                                    >
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${media.posterPath}`}
                                            alt={media.title}
                                            className="w-full h-full object-cover rounded-sm"
                                        />
                                    </div>
                                </Link>
                            ))}
                        </div>

                        {/* Pagination Info */}
                        <div className="flex justify-center items-center mt-6 text-xs sm:text-sm text-[#8898A9]">
                            <span>Page {page} of {totalPages}</span>
                            <span className="mx-2">•</span>
                            <span>{filteredList.length} total {activeTab === "movie" ? "movies" : "shows"}</span>
                        </div>
                    </>
                ) : (
                    <p className="text-white col-span-5 mt-3">
                        No {activeTab === "movie" ? "movies" : "tv"} in your watchlist.
                    </p>
                )}
            </div>

            {/* Pagination Buttons */}
            {paginatedList.length > 0 && (
                <div className="flex justify-center px-75 mt-8 mb-10">
                    <div className="flex justify-between items-center gap-4 w-full max-w-6xl">
                        <button
                            onClick={() => setPage(page - 1)}
                            disabled={!hasPrevPage}
                            className={`bg-white text-black rounded-sm px-4 py-2 font-medium text-sm hover:bg-gray-300 transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </button>

                        {/* Page Indicator */}
                        <div className="hidden sm:block text-white text-xs md:text-sm">
                            <span className="text-[#8898A9]">Page</span> <span className="font-bold">{page}</span> <span className="text-[#8898A9]">of</span> <span className="font-bold">{totalPages}</span>
                        </div>

                        <button
                            onClick={() => setPage(page + 1)}
                            disabled={!hasNextPage}
                            className={`bg-white text-black rounded-sm px-4 py-2 font-medium text-sm hover:bg-gray-300 transition ${
                                !hasNextPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            Next →
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}