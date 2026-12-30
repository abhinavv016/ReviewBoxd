"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Film, Heart, Star, Tv, X } from "lucide-react";
import type { RecentReviewCardItem } from "@/lib/recentReviews";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

function StarDisplay({
    rating,
    size = "sm",
    showOutOfFive = false,
}: {
    rating: number;
    size?: "sm" | "lg";
    showOutOfFive?: boolean;
}) {
    const iconSize = size === "lg" ? 18 : 12;
    const boxClass = size === "lg" ? "w-5 h-5" : "w-3 h-3";
    const textClass =
        size === "lg"
            ? "ml-1.5 text-sm font-bold text-[#D4AF37]"
            : "ml-1 text-[11px] font-semibold text-[#D4AF37]";

    return (
        <div
            className="inline-flex items-center gap-0.5"
            aria-label={`Rated ${rating} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map((index) => {
                const fillPct =
                    rating >= index ? 100 : rating >= index - 0.5 ? 50 : 0;
                return (
                    <span
                        key={index}
                        className={`relative ${boxClass} inline-flex items-center justify-center`}
                    >
                        <Star size={iconSize} className="text-white/20" strokeWidth={1.75} />
                        {fillPct > 0 && (
                            <span
                                className="pointer-events-none absolute inset-0 overflow-hidden inline-flex items-center justify-start"
                                style={{ width: `${fillPct}%` }}
                            >
                                <span className={`${boxClass} inline-flex items-center justify-center shrink-0`}>
                                    <Star
                                        size={iconSize}
                                        className="fill-[#D4AF37] text-[#D4AF37]"
                                        strokeWidth={1.75}
                                    />
                                </span>
                            </span>
                        )}
                    </span>
                );
            })}
            <span className={textClass}>
                {rating}
                {showOutOfFive && (
                    <span className="font-normal text-[#A19B8F]"> / 5</span>
                )}
            </span>
        </div>
    );
}

function formatReviewDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export default function RecentReviews({
    recentReviews,
    isLoggedIn = false,
}: {
    recentReviews: RecentReviewCardItem[];
    isLoggedIn?: boolean;
}) {
    const [selectedReview, setSelectedReview] = useState<RecentReviewCardItem | null>(null);
    const [mounted, setMounted] = useState(false);
    const items = recentReviews.slice(0, 8);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!selectedReview) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedReview(null);
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedReview]);

    const selectedPoster = selectedReview
        ? getTmdbImageUrl(selectedReview.posterPath, "w342")
        : null;
    const selectedYear = selectedReview?.releaseDate?.slice(0, 4);
    const selectedIsTv = selectedReview?.mediaType === "tv";
    const selectedContentHref = selectedReview
        ? `/content/${selectedReview.mediaType}/${selectedReview.mediaId}`
        : "/";
    const selectedProfileHref = selectedReview
        ? `/profile/${encodeURIComponent(selectedReview.username)}`
        : "/";

    const modal = mounted
        ? createPortal(
                  <AnimatePresence>
                      {selectedReview && (
                          <motion.div
                              key="review-modal-backdrop"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.16 }}
                              onClick={() => setSelectedReview(null)}
                              className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0A0B0F]/80 backdrop-blur-sm p-4"
                              role="dialog"
                              aria-modal="true"
                              aria-label={`Review of ${selectedReview.title} by ${selectedReview.username}`}
                          >
                              <motion.div
                                  key={`review-modal-card-${selectedReview.id}`}
                                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                                  transition={{ duration: 0.18, ease: "easeOut" }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="relative w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-[#14171F] border border-[#D4AF37]/35 shadow-[0_24px_64px_rgba(0,0,0,0.75),0_0_24px_rgba(212,175,55,0.12)] overflow-hidden text-[#F5F2EB]"
                              >
                                  {/* Close button */}
                                  <button
                                      type="button"
                                      onClick={() => setSelectedReview(null)}
                                      aria-label="Close review"
                                      className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer"
                                  >
                                      <X size={18} />
                                  </button>

                                  {/* Top: Poster + Clickable Movie/Series Name + Rating */}
                                  <div className="flex gap-4 items-start p-5 sm:p-6 pr-12 border-b border-[#D4AF37]/15 shrink-0">
                                      <Link
                                          href={selectedContentHref}
                                          prefetch={false}
                                          onClick={() => setSelectedReview(null)}
                                          className="relative w-20 sm:w-24 aspect-[2/3] shrink-0 rounded-lg overflow-hidden border border-[#D4AF37]/25 hover:border-[#D4AF37] bg-[#1B1F2A] transition-colors flex items-center justify-center shadow-lg"
                                      >
                                          {selectedPoster ? (
                                              <Image
                                                  src={selectedPoster}
                                                  alt={selectedReview.title}
                                                  fill
                                                  sizes="96px"
                                                  placeholder="blur"
                                                  blurDataURL={POSTER_BLUR_DATA_URL}
                                                  unoptimized={!isTmdbUrl(selectedPoster)}
                                                  className="object-cover"
                                              />
                                          ) : selectedIsTv ? (
                                              <Tv className="w-7 h-7 text-[#D4AF37]/45" />
                                          ) : (
                                              <Film className="w-7 h-7 text-[#D4AF37]/45" />
                                          )}
                                      </Link>

                                      <div className="flex-1 min-w-0 flex flex-col gap-2">
                                          <Link
                                              href={selectedContentHref}
                                              prefetch={false}
                                              onClick={() => setSelectedReview(null)}
                                              className="group/movie inline-flex items-start gap-1.5 text-lg sm:text-xl font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors leading-snug"
                                          >
                                              <span className="underline decoration-transparent group-hover/movie:decoration-[#D4AF37]/70 underline-offset-4 transition-colors">
                                                  {selectedReview.title}
                                                  {selectedYear && (
                                                      <span className="ml-1.5 text-sm font-normal text-[#A19B8F]">
                                                          ({selectedYear})
                                                      </span>
                                                  )}
                                              </span>
                                              <ExternalLink
                                                  size={14}
                                                  className="shrink-0 mt-1.5 text-[#A19B8F] group-hover/movie:text-[#D4AF37] transition-colors"
                                              />
                                          </Link>

                                          <div className="flex flex-wrap items-center gap-2">
                                              <span className="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-white/5 text-[#A19B8F] border border-white/10">
                                                  {selectedIsTv ? "TV Series" : "Movie"}
                                              </span>
                                              {selectedReview.liked && (
                                                  <Heart
                                                      size={15}
                                                      className="fill-[#E11D48] text-[#E11D48]"
                                                      aria-label="Loved by reviewer"
                                                  />
                                              )}
                                          </div>

                                          {selectedReview.rating !== null && (
                                              <div className="pt-0.5">
                                                  <StarDisplay
                                                      rating={selectedReview.rating}
                                                      size="lg"
                                                      showOutOfFive
                                                  />
                                              </div>
                                          )}
                                      </div>
                                  </div>

                                  {/* Middle: Full Review Text */}
                                  <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5">
                                      <p className="text-sm sm:text-base text-[#E8E3D9] leading-relaxed whitespace-pre-line italic">
                                          &ldquo;{selectedReview.content}&rdquo;
                                      </p>
                                  </div>

                                  {/* Bottom: Clickable Username + Date */}
                                  <div className="px-5 sm:px-6 py-4 bg-[#0E1118]/70 border-t border-[#D4AF37]/15 flex items-center justify-between gap-3 shrink-0">
                                      <Link
                                          href={selectedProfileHref}
                                          prefetch={false}
                                          onClick={() => setSelectedReview(null)}
                                          className="flex items-center gap-2.5 min-w-0 group/user"
                                      >
                                          <div className="relative w-8 h-8 shrink-0 rounded-full overflow-hidden border border-[#D4AF37]/50 bg-[#1B1F2A] flex items-center justify-center">
                                              {selectedReview.profileImage ? (
                                                  <Image
                                                      src={selectedReview.profileImage}
                                                      alt={selectedReview.username}
                                                      fill
                                                      sizes="32px"
                                                      unoptimized
                                                      className="object-cover"
                                                  />
                                              ) : (
                                                  <span className="text-xs font-bold uppercase text-[#D4AF37]">
                                                      {selectedReview.username.slice(0, 1)}
                                                  </span>
                                              )}
                                          </div>
                                          <div className="min-w-0">
                                              <div className="text-sm font-semibold text-[#F5F2EB] group-hover/user:text-[#D4AF37] group-hover/user:underline underline-offset-2 transition-colors truncate">
                                                  {selectedReview.username}
                                              </div>
                                              <div className="text-[11px] text-[#7B776E] group-hover/user:text-[#D4AF37]/80 transition-colors">
                                                  View profile
                                              </div>
                                          </div>
                                      </Link>

                                      <span className="text-xs text-[#7B776E] shrink-0">
                                          {formatReviewDate(selectedReview.updatedAt)}
                                      </span>
                                  </div>
                              </motion.div>
                          </motion.div>
                      )}
                  </AnimatePresence>,
                  document.body
              )
        : null;

    return (
        <div className="flex flex-col px-4 sm:px-6 md:px-8 max-w-6xl w-full mx-auto">
            <div className="mt-8 sm:mt-12 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                JUST REVIEWED
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {items.length === 0 ? (
                <p className="text-sm text-[#7B776E] py-8">
                    No reviews yet. Be the first to share your thoughts on a movie or series!
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 py-3 w-full">
                    {items.map((item) => {
                        const posterSrc = getTmdbImageUrl(item.posterPath, "w342");
                        const releaseYear = item.releaseDate?.slice(0, 4);
                        const isTv = item.mediaType === "tv";
                        const formattedDate = formatReviewDate(item.updatedAt);

                        return (
                            <article
                                key={item.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedReview(item)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        setSelectedReview(item);
                                    }
                                }}
                                aria-label={`Read full review of ${item.title} by ${item.username}`}
                                className="group flex flex-col justify-between overflow-hidden rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.45),0_0_14px_rgba(212,175,55,0.1)] cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/60"
                            >
                                {/* Top: Compact Poster + Title + Rating */}
                                <div className="flex gap-2.5 items-start shrink-0">
                                    <div className="relative w-12 aspect-[2/3] shrink-0 rounded overflow-hidden border border-white/10 group-hover:border-[#D4AF37]/50 bg-[#1B1F2A] transition-colors flex items-center justify-center">
                                        {posterSrc ? (
                                            <Image
                                                src={posterSrc}
                                                alt={item.title}
                                                fill
                                                sizes="48px"
                                                placeholder="blur"
                                                blurDataURL={POSTER_BLUR_DATA_URL}
                                                unoptimized={!isTmdbUrl(posterSrc)}
                                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : isTv ? (
                                            <Tv className="w-4 h-4 text-[#D4AF37]/45" />
                                        ) : (
                                            <Film className="w-4 h-4 text-[#D4AF37]/45" />
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                                        <h3 className="text-xs sm:text-[13px] font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors line-clamp-2 leading-snug">
                                            {item.title}
                                            {releaseYear && (
                                                <span className="ml-1 text-[11px] font-normal text-[#A19B8F]">
                                                    ({releaseYear})
                                                </span>
                                            )}
                                        </h3>

                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center rounded px-1.5 py-px text-[9px] font-medium uppercase tracking-wide bg-white/5 text-[#A19B8F] border border-white/10">
                                                {isTv ? "TV" : "Movie"}
                                            </span>
                                            {item.liked && (
                                                <Heart
                                                    size={11}
                                                    className="fill-[#E11D48] text-[#E11D48]"
                                                    aria-label="Loved by reviewer"
                                                />
                                            )}
                                        </div>

                                        {item.rating !== null && (
                                            <StarDisplay rating={item.rating} size="sm" />
                                        )}
                                    </div>
                                </div>

                                {/* Middle: Review Preview */}
                                <div className="my-2.5 flex-1 min-h-[3.25rem]">
                                    <p className="text-xs text-[#D7D2C8] leading-relaxed line-clamp-3 italic">
                                        &ldquo;{item.content}&rdquo;
                                    </p>
                                </div>

                                {/* Bottom: Reviewer & Date */}
                                <div className="pt-2.5 border-t border-[#D4AF37]/15 flex items-center justify-between gap-2 shrink-0">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <div className="relative w-5 h-5 shrink-0 rounded-full overflow-hidden border border-[#D4AF37]/40 bg-[#1B1F2A] flex items-center justify-center">
                                            {item.profileImage ? (
                                                <Image
                                                    src={item.profileImage}
                                                    alt={item.username}
                                                    fill
                                                    sizes="20px"
                                                    unoptimized
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <span className="text-[9px] font-bold uppercase text-[#D4AF37]">
                                                    {item.username.slice(0, 1)}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-[11px] font-semibold text-[#F5F2EB] truncate">
                                            {item.username}
                                        </span>
                                    </div>

                                    <span className="text-[10px] text-[#7B776E] shrink-0">
                                        {formattedDate}
                                    </span>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {modal}

            <div className="flex flex-col items-center mt-12 sm:mt-16 mb-8 text-[#F5F2EB] text-center px-4">
                <p className="text-lg sm:text-2xl md:text-3xl font-semibold max-w-2xl leading-snug">
                    Write and share reviews. Compile your own lists. Share your life in film/series.
                </p>
                <p className="text-sm sm:text-base text-[#A19B8F] mt-2">
                    {isLoggedIn
                        ? "Open any movie or series to log, rate, and review."
                        : "Sign up to create your own."}
                </p>
            </div>
        </div>
    );
}
