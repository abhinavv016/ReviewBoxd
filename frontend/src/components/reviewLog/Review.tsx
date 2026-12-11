"use client";

import Image from "next/image";
import CrossIcons from "@/icons/crossIcon";
import StarRating from "@/components/activity/StarRating";
import { motion } from "framer-motion";
import { Calendar } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

interface MediaItem {
    id: string | number;
    title?: string;
    name?: string;
    poster_path: string | null;
    media_type?: string;
    release_date?: string | null;
    first_air_date?: string | null;
}

interface ReviewProps {
    onClose: () => void;
    media: MediaItem;
    initialRating?: number | null;
    initialContent?: string;
    initialWatchedDate?: string | null;
    onSaved?: (result: { rating: number | null; content: string; watchedAt: string }) => void;
}

function getTodayDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export default function Review({
    onClose,
    media,
    initialRating = null,
    initialContent = "",
    initialWatchedDate = null,
    onSaved,
}: ReviewProps) {
    const todayStr = getTodayDateString();
    const { data: session } = useSession();
    const [reviewText, setReviewText] = useState(initialContent);
    const [rating, setRating] = useState<number | null>(initialRating);
    const [watchedDate, setWatchedDate] = useState<string>(initialWatchedDate || todayStr);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const dateInputRef = useRef<HTMLInputElement | null>(null);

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
                    title,
                    poster_path: media.poster_path,
                    media_type: media.media_type,
                    release_date: media.release_date || media.first_air_date || null,
                    content: reviewText,
                    rating,
                    watchedAt: watchedDate,
                })
            });

            const data = await res.json();

            if (res.ok) {
                onSaved?.({
                    rating: data.rating ?? rating,
                    content: data.content ?? reviewText,
                    watchedAt: data.watchedAt ?? watchedDate,
                });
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

    const modal = (
        <motion.div
            className="fixed inset-0 bg-[#0A0B0F]/80 flex items-center justify-center z-[9999] p-4 backdrop-blur-sm"
            onClick={handleOverlayClick}
            key="modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="relative w-full max-w-2xl bg-[#14171F] border border-[#D4AF37]/25 rounded-xl shadow-2xl p-5 sm:p-7 text-[#F5F2EB] max-h-[92vh] overflow-y-auto">
                {/* Header */}
                <div className="flex justify-between items-center pb-3 border-b border-white/10">
                    <span className="text-lg sm:text-xl font-bold">I Watched...</span>
                    <button
                        type="button"
                        className="text-[#A19B8F] hover:text-[#D4AF37] cursor-pointer p-1 transition-colors"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <CrossIcons />
                    </button>
                </div>

                {/* Content */}
                <div className="flex flex-col sm:flex-row gap-5 mt-5">
                    {/* Poster */}
                    <div className="relative w-24 sm:w-36 aspect-[2/3] shrink-0 rounded-lg overflow-hidden border border-[#D4AF37]/25 shadow-lg bg-[#1B1F2A] mx-auto sm:mx-0">
                        {(() => {
                            const posterSrc = getTmdbImageUrl(media.poster_path, "w342");
                            return posterSrc ? (
                                <Image
                                    src={posterSrc}
                                    alt={title}
                                    fill
                                    sizes="144px"
                                    placeholder="blur"
                                    blurDataURL={POSTER_BLUR_DATA_URL}
                                    unoptimized={!isTmdbUrl(posterSrc)}
                                    className="object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                    {title}
                                </div>
                            );
                        })()}
                    </div>

                    {/* Review Form Area */}
                    <div className="flex-1 min-w-0 flex flex-col gap-4">
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-[#F5F2EB] line-clamp-1">{title}</h2>
                            {releaseYear && <p className="text-xs sm:text-sm text-[#D4AF37]">{releaseYear}</p>}
                        </div>

                        <div>
                            <textarea
                                className="w-full rounded-lg p-3 text-sm text-[#F5F2EB] bg-[#0E1118] border border-white/10 focus:outline-none focus:ring-2 focus:ring-[#D4AF37] resize-y min-h-[120px] placeholder-[#7B776E]"
                                name="postContent"
                                placeholder="Add a review..."
                                rows={5}
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                            />
                        </div>

                        {/* Rating, Watched Date & Submit Bar */}
                        <div className="flex flex-wrap items-end justify-between gap-4 pt-3 border-t border-white/10">
                            {/* Star Rating */}
                            <div className="flex flex-col gap-1">
                                <span className="text-xs text-[#A19B8F] uppercase tracking-wider font-semibold">
                                    {rating !== null ? `Rating · ${rating} ★` : "Rating"}
                                </span>
                                <StarRating
                                    rating={rating}
                                    onChange={setRating}
                                    sizeClass="w-6 h-6 sm:w-7 sm:h-7"
                                />
                            </div>

                            {/* Watched Date Picker (defaults to today, allows previous dates) */}
                            <div className="flex flex-col gap-1">
                                <label
                                    htmlFor="watched-date"
                                    className="text-xs text-[#A19B8F] uppercase tracking-wider font-semibold"
                                >
                                    Watched On
                                </label>
                                <div
                                    onClick={() => dateInputRef.current?.showPicker?.()}
                                    className="flex items-center gap-2 bg-[#0E1118] border border-white/15 hover:border-[#D4AF37]/60 rounded-md px-2.5 py-1.5 cursor-pointer transition-colors"
                                >
                                    <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
                                    <input
                                        ref={dateInputRef}
                                        id="watched-date"
                                        type="date"
                                        max={todayStr}
                                        value={watchedDate}
                                        onChange={(e) => setWatchedDate(e.target.value || todayStr)}
                                        className="bg-transparent text-xs sm:text-sm text-[#F5F2EB] focus:outline-none cursor-pointer [color-scheme:dark]"
                                    />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="button"
                                onClick={submitReview}
                                disabled={isSubmitting}
                                className="bg-[#D4AF37] hover:bg-[#E5C158] px-5 py-2 rounded-md text-sm font-bold text-[#0A0B0F] transition-colors cursor-pointer shadow disabled:opacity-50 ml-auto"
                            >
                                {isSubmitting ? "Saving..." : "Save Review"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );

    if (typeof document === "undefined") return null;
    return createPortal(modal, document.body);
}