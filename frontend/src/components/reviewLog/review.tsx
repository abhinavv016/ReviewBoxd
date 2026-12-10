"use client";

import HeartIcon from "@/icons/activityIcon/heartIcon";
import CrossIcons from "@/icons/crossIcon";
import StarIcon from "@/icons/starIcon";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useState } from "react";

interface MediaItem {
    id: string | number;
    title?: string;
    name?: string;
    poster_path: string | null;
    release_date?: string | null;
    first_air_date?: string | null;
}

interface ReviewProps {
    onClose: () => void;
    media: MediaItem;
}

export default function Review({ onClose, media }: ReviewProps) {
    const { data: session } = useSession();
    const [reviewText, setReviewText] = useState("");
    const [rating, setRating] = useState<number>(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hoverRating, setHoverRating] = useState<number>(0);

    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    const title = media.title || media.name || "Untitled";
    const rawDate = media.release_date || media.first_air_date;
    const releaseYear = rawDate ? new Date(rawDate).getFullYear() : null;

    const submitReview = async () => {
        if (!session) return alert("Please login first");
        if (!reviewText.trim()) return alert("Please write a review");

        setIsSubmitting(true);

        try {
            const res = await fetch("/api/review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "saveReview",
                    mediaId: String(media.id),
                    content: reviewText,
                    rating
                })
            });

            const data = await res.json();

            if (res.ok) {
                alert("Review submitted successfully!");
                onClose();
            } else {
                alert(data.error || "Failed to submit review");
            }
        } catch (err) {
            console.error(err);
            alert("Error submitting review");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
            onClick={handleOverlayClick}
            key="modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="relative w-full max-w-2xl bg-[#2C3440] border border-white/15 rounded-xl shadow-2xl p-5 sm:p-7 text-white max-h-[92vh] overflow-y-auto">
                {/* Header */}
                <div className="flex justify-between items-center pb-3 border-b border-white/10">
                    <span className="text-lg sm:text-xl font-bold">I Watched...</span>
                    <button
                        type="button"
                        className="text-slate-400 hover:text-white cursor-pointer p-1 transition-colors"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <CrossIcons />
                    </button>
                </div>

                {/* Content */}
                <div className="flex flex-col sm:flex-row gap-5 mt-5">
                    {/* Poster */}
                    <div className="w-24 sm:w-36 aspect-[2/3] shrink-0 rounded-lg overflow-hidden border border-white/15 shadow-lg bg-slate-700 mx-auto sm:mx-0">
                        {media.poster_path ? (
                            <img
                                src={`https://image.tmdb.org/t/p/w500${media.poster_path}`}
                                alt={title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-slate-400">
                                {title}
                            </div>
                        )}
                    </div>

                    {/* Review Form Area */}
                    <div className="flex-1 min-w-0 flex flex-col gap-4">
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-white line-clamp-1">{title}</h2>
                            {releaseYear && <p className="text-xs sm:text-sm text-slate-400">{releaseYear}</p>}
                        </div>

                        <div>
                            <textarea
                                className="w-full rounded-lg p-3 text-sm text-white bg-[#1E252F] border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#04AB1D] resize-y min-h-[120px] placeholder-slate-400"
                                name="postContent"
                                placeholder="Add a review..."
                                rows={5}
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                            />
                        </div>

                        {/* Rating, Like & Submit Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                            {/* Star Rating */}
                            <div className="flex flex-col gap-1">
                                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                                    Rating
                                </span>
                                <div className="flex gap-1.5">
                                    {[1, 2, 3, 4, 5].map((num) => {
                                        const colorClass = (hoverRating || rating) >= num ? "text-yellow-400" : "text-slate-600";
                                        return (
                                            <button
                                                type="button"
                                                key={num}
                                                onClick={() => setRating(num)}
                                                onMouseEnter={() => setHoverRating(num)}
                                                onMouseLeave={() => setHoverRating(0)}
                                                className={`cursor-pointer transition-colors p-0.5 ${colorClass}`}
                                            >
                                                <StarIcon />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Like Toggle */}
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                                    Like
                                </span>
                                <div className="p-1">
                                    <HeartIcon media={media as any} />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="button"
                                onClick={submitReview}
                                disabled={isSubmitting}
                                className="bg-[#04AB1D] hover:bg-[#008814] px-5 py-2 rounded-md text-sm font-bold text-white transition-colors cursor-pointer shadow disabled:opacity-50 ml-auto"
                            >
                                {isSubmitting ? "Saving..." : "Save Review"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}