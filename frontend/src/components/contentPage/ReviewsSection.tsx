"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useSession } from "next-auth/react";

export interface ContentReviewItem {
    id: number;
    content: string;
    rating: number | null;
    updatedAt: string;
    liked: boolean;
    username: string;
}

export default function ReviewsSection({ reviews }: { reviews: ContentReviewItem[] }) {
    const { data: session } = useSession();
    const currentUsername = session?.user?.username || null;

    const sortedReviews = useMemo(() => {
        if (!currentUsername) return reviews;
        return [...reviews].sort(
            (a, b) =>
                Number(b.username === currentUsername) - Number(a.username === currentUsername)
        );
    }, [reviews, currentUsername]);

    return (
        <section className="mt-12 sm:mt-16 w-full">
            <div className="flex items-center justify-between text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <h2>REVIEWS</h2>
                <span>{sortedReviews.length} total</span>
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {sortedReviews.length === 0 ? (
                <p className="text-sm text-[#A19B8F] py-6">
                    No reviews yet. Click &ldquo;Review or Log&rdquo; to share your thoughts!
                </p>
            ) : (
                <div className="flex flex-col gap-3.5 mt-4">
                    {sortedReviews.map((review) => {
                        const isCurrentUser = Boolean(
                            currentUsername && review.username === currentUsername
                        );
                        return (
                            <div
                                key={review.id}
                                className={`p-4 rounded-lg border ${
                                    isCurrentUser
                                        ? "bg-[#14171F] border-[#D4AF37]/40"
                                        : "bg-[#14171F]/80 border-white/10"
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link
                                            href={`/profile/${review.username}`}
                                            prefetch={false}
                                            className="text-sm font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors"
                                        >
                                            {review.username}
                                        </Link>
                                        {isCurrentUser && (
                                            <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                                                Your Review
                                            </span>
                                        )}
                                        {review.rating !== null && (
                                            <span className="text-xs font-semibold text-[#D4AF37]">
                                                ★ {review.rating} / 5
                                            </span>
                                        )}
                                        {review.liked && (
                                            <span className="text-xs text-[#E11D48]">♥</span>
                                        )}
                                    </div>
                                    <span className="text-xs text-[#A19B8F]">
                                        {new Date(review.updatedAt).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                        })}
                                    </span>
                                </div>

                                <p className="mt-2.5 text-sm text-[#D7D2C8] whitespace-pre-line leading-relaxed">
                                    {review.content}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
