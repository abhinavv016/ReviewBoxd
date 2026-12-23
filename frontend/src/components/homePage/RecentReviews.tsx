import Image from "next/image";
import Link from "next/link";
import { Film, Heart, Star, Tv } from "lucide-react";
import type { RecentReviewCardItem } from "@/lib/recentReviews";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

function StarDisplay({ rating }: { rating: number }) {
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
                        className="relative w-3.5 h-3.5 inline-flex items-center justify-center"
                    >
                        <Star size={13} className="text-white/20" strokeWidth={1.75} />
                        {fillPct > 0 && (
                            <span
                                className="pointer-events-none absolute inset-0 overflow-hidden inline-flex items-center justify-start"
                                style={{ width: `${fillPct}%` }}
                            >
                                <span className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0">
                                    <Star
                                        size={13}
                                        className="fill-[#D4AF37] text-[#D4AF37]"
                                        strokeWidth={1.75}
                                    />
                                </span>
                            </span>
                        )}
                    </span>
                );
            })}
            <span className="ml-1 text-[11px] font-semibold text-[#D4AF37]">
                {rating}
            </span>
        </div>
    );
}

export default function RecentReviews({
    recentReviews,
    isLoggedIn = false,
}: {
    recentReviews: RecentReviewCardItem[];
    isLoggedIn?: boolean;
}) {
    return (
        <div className="flex flex-col px-4 sm:px-6 md:px-8 max-w-6xl w-full mx-auto">
            <div className="mt-8 sm:mt-12 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                JUST REVIEWED
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {recentReviews.length === 0 ? (
                <p className="text-sm text-[#7B776E] py-8">
                    No reviews yet. Be the first to share your thoughts on a movie or series!
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 py-3 w-full">
                    {recentReviews.map((item) => {
                        const posterSrc = getTmdbImageUrl(item.posterPath, "w342");
                        const releaseYear = item.releaseDate?.slice(0, 4);
                        const isTv = item.mediaType === "tv";
                        const contentHref = `/content/${item.mediaType}/${item.mediaId}`;
                        const formattedDate = new Date(item.updatedAt).toLocaleDateString(
                            "en-US",
                            {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            }
                        );

                        return (
                            <article
                                key={item.id}
                                className="group sm:aspect-square flex flex-col justify-between overflow-hidden rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,0,0,0.5),0_0_16px_rgba(212,175,55,0.1)]"
                            >
                                {/* Top: Poster + Title + Rating */}
                                <div className="flex gap-3.5 items-start shrink-0">
                                    <Link
                                        href={contentHref}
                                        prefetch={false}
                                        className="relative w-16 sm:w-20 aspect-[2/3] shrink-0 rounded-md overflow-hidden border border-white/10 group-hover:border-[#D4AF37]/50 bg-[#1B1F2A] transition-colors flex items-center justify-center"
                                    >
                                        {posterSrc ? (
                                            <Image
                                                src={posterSrc}
                                                alt={item.title}
                                                fill
                                                sizes="80px"
                                                placeholder="blur"
                                                blurDataURL={POSTER_BLUR_DATA_URL}
                                                unoptimized={!isTmdbUrl(posterSrc)}
                                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : isTv ? (
                                            <Tv className="w-6 h-6 text-[#D4AF37]/45" />
                                        ) : (
                                            <Film className="w-6 h-6 text-[#D4AF37]/45" />
                                        )}
                                    </Link>

                                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                                        <Link
                                            href={contentHref}
                                            prefetch={false}
                                            className="text-sm sm:text-base font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors line-clamp-2 leading-snug"
                                        >
                                            {item.title}
                                            {releaseYear && (
                                                <span className="ml-1.5 text-xs font-normal text-[#A19B8F]">
                                                    ({releaseYear})
                                                </span>
                                            )}
                                        </Link>

                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide bg-white/5 text-[#A19B8F] border border-white/10">
                                                {isTv ? "TV" : "Movie"}
                                            </span>
                                            {item.liked && (
                                                <Heart
                                                    size={13}
                                                    className="fill-[#E11D48] text-[#E11D48]"
                                                    aria-label="Loved by reviewer"
                                                />
                                            )}
                                        </div>

                                        {item.rating !== null && (
                                            <StarDisplay rating={item.rating} />
                                        )}
                                    </div>
                                </div>

                                {/* Middle: Review text */}
                                <Link
                                    href={contentHref}
                                    prefetch={false}
                                    className="my-3.5 flex-1 min-h-0 overflow-hidden"
                                >
                                    <p className="text-xs sm:text-sm text-[#D7D2C8] leading-relaxed line-clamp-4 sm:line-clamp-5 italic">
                                        &ldquo;{item.content}&rdquo;
                                    </p>
                                </Link>

                                {/* Bottom: Reviewer & Date */}
                                <div className="pt-3 border-t border-[#D4AF37]/15 flex items-center justify-between gap-2 shrink-0">
                                    <Link
                                        href={`/profile/${item.username}`}
                                        prefetch={false}
                                        className="flex items-center gap-2 min-w-0 group/user"
                                    >
                                        <div className="relative w-6 h-6 shrink-0 rounded-full overflow-hidden border border-[#D4AF37]/40 bg-[#1B1F2A] flex items-center justify-center">
                                            {item.profileImage ? (
                                                <Image
                                                    src={item.profileImage}
                                                    alt={item.username}
                                                    fill
                                                    sizes="24px"
                                                    unoptimized
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <span className="text-[10px] font-bold uppercase text-[#D4AF37]">
                                                    {item.username.slice(0, 1)}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs font-semibold text-[#F5F2EB] group-hover/user:text-[#D4AF37] transition-colors truncate">
                                            {item.username}
                                        </span>
                                    </Link>

                                    <span className="text-[11px] text-[#7B776E] shrink-0">
                                        {formattedDate}
                                    </span>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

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
