import Link from "next/link";

export interface ContentReviewItem {
    id: number;
    content: string;
    rating: number | null;
    updatedAt: Date;
    liked: boolean;
    isCurrentUser: boolean;
    username: string;
}

export default function ReviewsSection({ reviews }: { reviews: ContentReviewItem[] }) {
    return (
        <section className="mt-12 sm:mt-16 w-full">
            <div className="flex items-center justify-between text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <h2>REVIEWS</h2>
                <span>{reviews.length} total</span>
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {reviews.length === 0 ? (
                <p className="text-sm text-[#A19B8F] py-6">
                    No reviews yet. Click &ldquo;Review or Log&rdquo; to share your thoughts!
                </p>
            ) : (
                <div className="flex flex-col gap-3.5 mt-4">
                    {reviews.map((review) => (
                        <div
                            key={review.id}
                            className={`p-4 rounded-lg border ${
                                review.isCurrentUser
                                    ? "bg-[#14171F] border-[#D4AF37]/40"
                                    : "bg-[#14171F]/80 border-white/10"
                            }`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={`/profile/${review.username}`}
                                        className="text-sm font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors"
                                    >
                                        {review.username}
                                    </Link>
                                    {review.isCurrentUser && (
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
                                    {review.updatedAt.toLocaleDateString("en-US", {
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
                    ))}
                </div>
            )}
        </section>
    );
}
