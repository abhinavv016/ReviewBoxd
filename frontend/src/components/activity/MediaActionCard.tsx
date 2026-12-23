"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { IoEyeSharp } from "react-icons/io5";
import { FaHeart } from "react-icons/fa";
import { TbClockCheck, TbClockPlus } from "react-icons/tb";
import StarRating from "./StarRating";
import Review from "../reviewLog/Review";
import type { UserMediaStatus } from "@/lib/userMediaStatus";

export interface ActionMedia {
    id: string;
    title: string;
    release_date: string;
    poster_path: string;
    media_type: string;
}

interface MediaActionCardProps {
    media: ActionMedia;
    initialStatus?: UserMediaStatus;
}

export default function MediaActionCard({ media, initialStatus }: MediaActionCardProps) {
    const { data: session } = useSession();
    const pathname = usePathname();
    const router = useRouter();

    const [watched, setWatched] = useState(initialStatus?.watched ?? false);
    const [liked, setLiked] = useState(initialStatus?.liked ?? false);
    const [inWatchlist, setInWatchlist] = useState(initialStatus?.inWatchlist ?? false);
    const [rating, setRating] = useState<number | null>(initialStatus?.rating ?? null);
    const [reviewContent, setReviewContent] = useState(initialStatus?.reviewContent ?? "");
    const [watchedDate, setWatchedDate] = useState<string | null>(initialStatus?.watchedAt ?? null);

    const [busyAction, setBusyAction] = useState<string | null>(null);
    const [isReviewVisible, setIsReviewVisible] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!initialStatus) return;
        setWatched(initialStatus.watched);
        setLiked(initialStatus.liked);
        setInWatchlist(initialStatus.inWatchlist);
        setRating(initialStatus.rating);
        setReviewContent(initialStatus.reviewContent);
        setWatchedDate(initialStatus.watchedAt);
    }, [initialStatus]);

    const handleToggleWatched = async () => {
        if (!session) {
            alert("Please login first");
            return;
        }
        if (busyAction) return;

        const prevWatched = watched;
        const prevLiked = liked;
        const prevWatchlist = inWatchlist;

        setWatched(!prevWatched);
        if (!prevWatched) {
            setInWatchlist(false);
        } else {
            setLiked(false);
        }

        setBusyAction("watch");
        try {
            const res = await fetch("/api/watchedMovie", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(media),
            });
            const data = await res.json();
            if (!res.ok) {
                setWatched(prevWatched);
                setLiked(prevLiked);
                setInWatchlist(prevWatchlist);
                alert(data.error || "Failed to update watched status");
                return;
            }
            const nextWatched = typeof data.watched === "boolean" ? data.watched : !data.removed;
            setWatched(nextWatched);
            if (!nextWatched) {
                setLiked(false);
            } else {
                setInWatchlist(false);
            }
            if (media.media_type === "tv") {
                window.dispatchEvent(
                    new CustomEvent("rb:series-watched-updated", {
                        detail: { mediaId: String(media.id), watched: nextWatched },
                    })
                );
            }
            router.refresh();
        } catch (err) {
            console.error(err);
            setWatched(prevWatched);
            setLiked(prevLiked);
            setInWatchlist(prevWatchlist);
        } finally {
            setBusyAction(null);
        }
    };

    const handleToggleLike = async () => {
        if (!session) {
            alert("Please login first");
            return;
        }
        if (busyAction) return;

        const prevLiked = liked;
        setBusyAction("like");
        try {
            const res = await fetch("/api/watchedMovie/like", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "toggleLike", mediaId: String(media.id) }),
            });
            const data = await res.json();
            if (res.ok) {
                setLiked(Boolean(data.liked));
                router.refresh();
            } else {
                setLiked(prevLiked);
                alert(data.error || "You must watch this title before loving it");
            }
        } catch (err) {
            console.error("Failed to toggle like:", err);
            setLiked(prevLiked);
        } finally {
            setBusyAction(null);
        }
    };

    const handleToggleWatchlist = async () => {
        if (!session) {
            alert("Please login first");
            return;
        }
        if (busyAction) return;

        const prevWatchlist = inWatchlist;
        setInWatchlist(!prevWatchlist);
        setBusyAction("watchlist");
        try {
            const res = await fetch("/api/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(media),
            });
            const data = await res.json();
            if (!res.ok) {
                setInWatchlist(prevWatchlist);
                alert(data.error || "Failed to update watchlist");
                return;
            }
            const nextInWatchlist =
                typeof data.inWatchlist === "boolean" ? data.inWatchlist : !data.removed;
            setInWatchlist(nextInWatchlist);
            router.refresh();
        } catch (err) {
            console.error(err);
            setInWatchlist(prevWatchlist);
        } finally {
            setBusyAction(null);
        }
    };

    const handleRatingChange = async (nextRating: number | null) => {
        if (!session) {
            alert("Please login first");
            return;
        }
        if (busyAction) return;

        const prevRating = rating;
        const prevWatched = watched;
        const prevWatchlist = inWatchlist;

        setRating(nextRating);
        if (nextRating !== null) {
            setWatched(true);
            setInWatchlist(false);
        }

        setBusyAction("rating");
        try {
            const res = await fetch("/api/review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "saveRating",
                    mediaId: String(media.id),
                    title: media.title,
                    poster_path: media.poster_path,
                    media_type: media.media_type,
                    release_date: media.release_date || null,
                    rating: nextRating,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setRating(prevRating);
                setWatched(prevWatched);
                setInWatchlist(prevWatchlist);
                alert(data.error || "Failed to save rating");
                return;
            }
            setRating(data.rating ?? null);
            if (typeof data.watched === "boolean") setWatched(data.watched);
            if (typeof data.inWatchlist === "boolean") setInWatchlist(data.inWatchlist);
            router.refresh();
        } catch (err) {
            console.error(err);
            setRating(prevRating);
            setWatched(prevWatched);
            setInWatchlist(prevWatchlist);
        } finally {
            setBusyAction(null);
        }
    };

    const copylink = () => {
        const base = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        navigator.clipboard.writeText(base + pathname);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    return (
        <div className="w-full">
            <div className="flex flex-col items-center bg-[#14171F]/95 w-full rounded-lg border border-[#D4AF37]/20 shadow-xl overflow-hidden text-[#F5F2EB]">
                {/* Primary Actions: Watch/Watched, Love/Loved, Watchlist/Added */}
                <div className="grid grid-cols-3 w-full py-3 px-2 sm:px-3">
                    <button
                        type="button"
                        onClick={handleToggleWatched}
                        disabled={busyAction === "watch"}
                        className="group flex flex-col items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                    >
                        <IoEyeSharp
                            className={`text-2xl sm:text-3xl transition-colors ${
                                watched
                                    ? "text-[#10B981]"
                                    : "text-[#9E998E] group-hover:text-[#10B981]"
                            }`}
                        />
                        <span
                            className={`text-[11px] sm:text-xs mt-1 transition-colors ${
                                watched
                                    ? "text-[#10B981] font-semibold"
                                    : "text-[#A19B8F] group-hover:text-[#10B981]"
                            }`}
                        >
                            {watched ? "Watched" : "Watch"}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={handleToggleLike}
                        disabled={busyAction === "like"}
                        className="group flex flex-col items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                    >
                        <FaHeart
                            className={`text-2xl sm:text-3xl transition-colors ${
                                liked
                                    ? "text-[#E11D48]"
                                    : "text-[#9E998E] group-hover:text-[#E11D48]"
                            }`}
                        />
                        <span
                            className={`text-[11px] sm:text-xs mt-1 transition-colors ${
                                liked
                                    ? "text-[#E11D48] font-semibold"
                                    : "text-[#A19B8F] group-hover:text-[#E11D48]"
                            }`}
                        >
                            {liked ? "Loved" : "Love"}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={handleToggleWatchlist}
                        disabled={busyAction === "watchlist"}
                        className="group flex flex-col items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                    >
                        {inWatchlist ? (
                            <TbClockCheck className="text-2xl sm:text-3xl text-[#D4AF37] transition-colors" />
                        ) : (
                            <TbClockPlus className="text-2xl sm:text-3xl text-[#9E998E] group-hover:text-[#D4AF37] transition-colors" />
                        )}
                        <span
                            className={`text-[11px] sm:text-xs mt-1 transition-colors ${
                                inWatchlist
                                    ? "text-[#D4AF37] font-semibold"
                                    : "text-[#A19B8F] group-hover:text-[#D4AF37]"
                            }`}
                        >
                            {inWatchlist ? "Added" : "Watchlist"}
                        </span>
                    </button>
                </div>

                {/* Half-Star Rating Bar */}
                <div className="border-t border-white/10 w-full"></div>
                <div className="w-full py-2.5 px-3 flex flex-col items-center gap-1.5">
                    <span className="text-[11px] uppercase tracking-wider text-[#A19B8F]">
                        {rating !== null ? `Rated · ${rating} ★` : "Rate"}
                    </span>
                    <StarRating
                        rating={rating}
                        onChange={handleRatingChange}
                        disabled={busyAction === "rating"}
                    />
                </div>

                {/* Review or Log Button */}
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={() => setIsReviewVisible(true)}
                    className="flex justify-center items-center text-xs sm:text-sm h-9 w-full hover:bg-white/5 hover:text-[#D4AF37] cursor-pointer transition-colors font-medium"
                >
                    {reviewContent ? "Edit Review" : "Review or Log"}
                </button>

                {/* Share Button */}
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={copylink}
                    className="flex justify-center items-center text-xs sm:text-sm h-8 w-full hover:bg-white/5 hover:text-[#F5F2EB] text-[#A19B8F] cursor-pointer transition-colors"
                >
                    {copied ? "Link Copied!" : "Share"}
                </button>
            </div>

            <AnimatePresence>
                {isReviewVisible && (
                    <Review
                        onClose={() => setIsReviewVisible(false)}
                        media={media}
                        initialRating={rating}
                        initialContent={reviewContent}
                        initialWatchedDate={watchedDate}
                        onSaved={({ rating: savedRating, content: savedContent, watchedAt: savedWatchedAt }) => {
                            setRating(savedRating);
                            setReviewContent(savedContent);
                            setWatchedDate(savedWatchedAt);
                            setWatched(true);
                            setInWatchlist(false);
                            window.dispatchEvent(
                                new CustomEvent("rb:reviews-updated", {
                                    detail: { mediaId: String(media.id) },
                                })
                            );
                            router.refresh();
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
