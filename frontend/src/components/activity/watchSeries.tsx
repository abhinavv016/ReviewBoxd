"use client";

import EyeIcon from "@/icons/eyeIcon";
import HeartIcon from "@/icons/heartIcon";
import StarIcon from "@/icons/starIcon";
import WatchLaterIcon from "@/icons/watchLaterIcon";
import { AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Review from "../reviewLog/Review";

interface Media {
    id: string;
    media_type: string;
    title: string;
    poster_path: string;
    release_date: string;
}

interface WatchSeriesProps {
    media: Media;
}

export default function WatchedSeries({ media }: WatchSeriesProps) {
    const [isReviewVisible, setIsReviewVisible] = useState(false);
    const pathname = usePathname();

    const copylink = () => {
        const base = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        navigator.clipboard.writeText(base + pathname);
        alert("Copied link to clipboard!");
    };

    const handleOpenReview = () => setIsReviewVisible(true);
    const handleCloseReview = () => setIsReviewVisible(false);

    return (
        <div className="w-full">
            {/* Unified Responsive Action Card */}
            <div className="flex flex-col items-center bg-[#0E344E] w-full rounded-lg border border-white/10 shadow-xl overflow-hidden text-white">
                {/* Primary Actions: Watch, Like, Watchlist */}
                <div className="flex justify-around items-center w-full py-3 px-2 sm:px-4">
                    <div className="flex flex-col items-center text-slate-300 hover:text-[#FF9010] cursor-pointer transition-colors">
                        <EyeIcon color="text-slate-300 hover:text-[#FF9010]" size="text-2xl sm:text-3xl" />
                        <span className="text-[11px] sm:text-xs mt-1">Watch</span>
                    </div>

                    <div className="flex flex-col items-center text-slate-300 hover:text-[#00BA2F] cursor-pointer transition-colors">
                        <HeartIcon color="text-slate-300 hover:text-[#00BA2F]" size="text-2xl sm:text-3xl" />
                        <span className="text-[11px] sm:text-xs mt-1">Like</span>
                    </div>

                    <div className="flex flex-col items-center text-slate-300 hover:text-[#40BCF4] cursor-pointer transition-colors">
                        <WatchLaterIcon media={media} color="text-slate-300 hover:text-[#40BCF4]" size="text-2xl sm:text-3xl" />
                        <span className="text-[11px] sm:text-xs mt-1">Watchlist</span>
                    </div>
                </div>

                {/* Rating Bar */}
                <div className="border-t border-white/10 w-full"></div>
                <div className="w-full text-xs sm:text-sm py-2 text-center text-slate-300">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400">Rate</span>
                    <div className="flex justify-center gap-1 sm:gap-2 mt-1 text-yellow-400">
                        <StarIcon /> <StarIcon /> <StarIcon /> <StarIcon /> <StarIcon />
                    </div>
                </div>

                {/* Review or Log Button */}
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={handleOpenReview}
                    className="flex justify-center items-center text-xs sm:text-sm h-9 w-full hover:bg-white/10 hover:text-[#00E054] cursor-pointer transition-colors font-medium"
                >
                    Review or Log
                </button>

                {/* Share Button */}
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={copylink}
                    className="flex justify-center items-center text-xs sm:text-sm h-8 w-full hover:bg-white/10 hover:text-white text-slate-300 cursor-pointer transition-colors"
                >
                    Share
                </button>
            </div>

            <AnimatePresence>
                {isReviewVisible && <Review onClose={handleCloseReview} media={media} />}
            </AnimatePresence>
        </div>
    );
}