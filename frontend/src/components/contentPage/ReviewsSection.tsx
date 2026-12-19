"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowRight, Heart, MessageSquare } from "lucide-react";
import CustomSelect, { type CustomSelectOption } from "@/components/ui/CustomSelect";

export interface ReviewReplyItem {
    id: number;
    content: string;
    createdAt: string;
    username: string;
}

export interface ContentReviewItem {
    id: number;
    content: string;
    rating: number | null;
    updatedAt: string;
    liked: boolean;
    likedCount: number;
    viewerLiked?: boolean;
    username: string;
    replies?: ReviewReplyItem[];
}

type ReviewSortOption =
    | "most_recent"
    | "least_recent"
    | "most_liked"
    | "least_liked";

const REVIEW_SORT_OPTIONS: readonly CustomSelectOption<ReviewSortOption>[] = [
    { value: "most_recent", label: "Most Recent" },
    { value: "least_recent", label: "Least Recent" },
    { value: "most_liked", label: "Most Liked" },
    { value: "least_liked", label: "Least Liked" },
];

export default function ReviewsSection({
    mediaId,
    mediaType,
    reviews: initialReviews,
    showAll = false,
}: {
    mediaId: string;
    mediaType: "movie" | "tv";
    reviews: ContentReviewItem[];
    showAll?: boolean;
}) {
    const { data: session } = useSession();
    const currentUsername = session?.user?.username || null;
    const viewerId = session?.user?.id || null;

    const [reviews, setReviews] = useState<ContentReviewItem[]>(initialReviews);
    const [sortBy, setSortBy] = useState<ReviewSortOption>("most_recent");
    const [likingIds, setLikingIds] = useState<Record<number, boolean>>({});
    const [replyingToId, setReplyingToId] = useState<number | null>(null);
    const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
    const [submittingReplyId, setSubmittingReplyId] = useState<number | null>(null);
    const [replyError, setReplyError] = useState<string | null>(null);

    useEffect(() => {
        setReviews(initialReviews);
    }, [initialReviews]);

    const fetchFreshReviews = useCallback(async () => {
        try {
            const res = await fetch(
                `/api/review?mediaId=${encodeURIComponent(mediaId)}`,
                { cache: "no-store" }
            );
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data?.reviews)) {
                setReviews(data.reviews);
            }
        } catch {
            // Keep existing list on transient error
        }
    }, [mediaId]);

    useEffect(() => {
        void fetchFreshReviews();
    }, [fetchFreshReviews, viewerId]);

    useEffect(() => {
        const handleReviewsUpdated = (event: Event) => {
            const custom = event as CustomEvent<{ mediaId?: string }>;
            if (!custom.detail?.mediaId || custom.detail.mediaId === mediaId) {
                void fetchFreshReviews();
            }
        };

        window.addEventListener("rb:reviews-updated", handleReviewsUpdated);
        return () => window.removeEventListener("rb:reviews-updated", handleReviewsUpdated);
    }, [mediaId, fetchFreshReviews]);

    const handleToggleReviewLike = async (reviewId: number) => {
        if (!session) {
            alert("Please login first to like reviews");
            return;
        }
        if (likingIds[reviewId]) return;

        const target = reviews.find((r) => r.id === reviewId);
        if (!target) return;

        const prevLiked = Boolean(target.viewerLiked);
        const prevCount = target.likedCount ?? 0;
        const optimisticLiked = !prevLiked;
        const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

        setLikingIds((prev) => ({ ...prev, [reviewId]: true }));
        setReviews((prev) =>
            prev.map((r) =>
                r.id === reviewId
                    ? { ...r, viewerLiked: optimisticLiked, likedCount: optimisticCount }
                    : r
            )
        );

        try {
            const res = await fetch("/api/review/like", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reviewId }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || "Failed to update like");
            }
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId
                        ? {
                              ...r,
                              viewerLiked: Boolean(data.liked),
                              likedCount: Number(data.likedCount ?? optimisticCount),
                          }
                        : r
                )
            );
        } catch {
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId
                        ? { ...r, viewerLiked: prevLiked, likedCount: prevCount }
                        : r
                )
            );
        } finally {
            setLikingIds((prev) => ({ ...prev, [reviewId]: false }));
        }
    };

    const handleToggleReplyBox = (reviewId: number) => {
        if (!session) {
            alert("Please login first to reply to reviews");
            return;
        }
        setReplyError(null);
        setReplyingToId((prev) => (prev === reviewId ? null : reviewId));
    };

    const handleSubmitReply = async (e: React.FormEvent, reviewId: number) => {
        e.preventDefault();
        if (!session) {
            alert("Please login first to reply to reviews");
            return;
        }

        const draft = (replyDrafts[reviewId] || "").trim();
        if (!draft) {
            setReplyError("Please enter a reply.");
            return;
        }

        setReplyError(null);
        setSubmittingReplyId(reviewId);
        try {
            const res = await fetch("/api/review/reply", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reviewId, content: draft }),
            });
            const data = await res.json();
            if (!res.ok) {
                setReplyError(data?.error || "Failed to post reply.");
                return;
            }

            if (data?.reply) {
                setReviews((prev) =>
                    prev.map((r) =>
                        r.id === reviewId
                            ? { ...r, replies: [...(r.replies || []), data.reply] }
                            : r
                    )
                );
            }
            setReplyDrafts((prev) => ({ ...prev, [reviewId]: "" }));
            setReplyingToId(null);
        } catch {
            setReplyError("Network error while posting reply.");
        } finally {
            setSubmittingReplyId(null);
        }
    };

    const sortedReviews = useMemo(() => {
        return [...reviews].sort((a, b) => {
            const timeA = new Date(a.updatedAt).getTime();
            const timeB = new Date(b.updatedAt).getTime();
            const likesA = a.likedCount ?? 0;
            const likesB = b.likedCount ?? 0;

            switch (sortBy) {
                case "least_recent":
                    return timeA - timeB;
                case "most_liked":
                    if (likesB !== likesA) return likesB - likesA;
                    return timeB - timeA;
                case "least_liked":
                    if (likesA !== likesB) return likesA - likesB;
                    return timeB - timeA;
                case "most_recent":
                default:
                    return timeB - timeA;
            }
        });
    }, [reviews, sortBy]);

    const visibleReviews = showAll ? sortedReviews : sortedReviews.slice(0, 3);
    const hasMoreReviews = !showAll && sortedReviews.length > 3;

    return (
        <section className="mt-12 sm:mt-16 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <div className="flex items-center gap-3">
                    <h2>REVIEWS</h2>
                    <span className="text-xs font-normal normal-case tracking-normal text-[#7B776E]">
                        {sortedReviews.length} total
                    </span>
                </div>

                {sortedReviews.length > 0 && (
                    <CustomSelect
                        ariaLabel="Sort reviews"
                        value={sortBy}
                        onChange={setSortBy}
                        options={REVIEW_SORT_OPTIONS}
                    />
                )}
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {sortedReviews.length === 0 ? (
                <p className="text-sm text-[#A19B8F] py-6">
                    No reviews yet. Click &ldquo;Review or Log&rdquo; to share your thoughts!
                </p>
            ) : (
                <div className="flex flex-col gap-3.5 mt-4">
                    {visibleReviews.map((review) => {
                        const isCurrentUser = Boolean(
                            currentUsername && review.username === currentUsername
                        );
                        const likeCount = review.likedCount ?? 0;
                        const isLikedByViewer = Boolean(review.viewerLiked);
                        const replies = review.replies || [];
                        const isReplying = replyingToId === review.id;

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
                                            <span
                                                title="Author loved this title"
                                                className="text-xs text-[#E11D48]"
                                            >
                                                ♥
                                            </span>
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

                                <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap items-center gap-2.5">
                                    <button
                                        type="button"
                                        disabled={Boolean(likingIds[review.id])}
                                        onClick={() => void handleToggleReviewLike(review.id)}
                                        aria-pressed={isLikedByViewer}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer disabled:opacity-60 ${
                                            isLikedByViewer
                                                ? "bg-[#E11D48]/15 border-[#E11D48]/40 text-[#FB7185]"
                                                : "bg-[#0E1118] border-white/10 text-[#A19B8F] hover:text-[#F5F2EB] hover:border-[#D4AF37]/40"
                                        }`}
                                    >
                                        <Heart
                                            size={13}
                                            className={isLikedByViewer ? "fill-[#E11D48] text-[#E11D48]" : ""}
                                        />
                                        <span>{isLikedByViewer ? "Liked" : "Like review"}</span>
                                        <span className="text-[11px] opacity-85">
                                            ({likeCount})
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleToggleReplyBox(review.id)}
                                        aria-expanded={isReplying}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                                            isReplying
                                                ? "bg-[#D4AF37]/15 border-[#D4AF37]/45 text-[#D4AF37]"
                                                : "bg-[#0E1118] border-white/10 text-[#A19B8F] hover:text-[#F5F2EB] hover:border-[#D4AF37]/40"
                                        }`}
                                    >
                                        <MessageSquare size={13} />
                                        <span>Reply</span>
                                        {replies.length > 0 && (
                                            <span className="text-[11px] opacity-85">
                                                ({replies.length})
                                            </span>
                                        )}
                                    </button>
                                </div>

                                {/* Inline Reply Form */}
                                {isReplying && (
                                    <form
                                        onSubmit={(e) => void handleSubmitReply(e, review.id)}
                                        className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-2"
                                    >
                                        <textarea
                                            rows={2}
                                            maxLength={1000}
                                            placeholder={`Reply to ${review.username}...`}
                                            value={replyDrafts[review.id] || ""}
                                            onChange={(e) => {
                                                setReplyError(null);
                                                setReplyDrafts((prev) => ({
                                                    ...prev,
                                                    [review.id]: e.target.value,
                                                }));
                                            }}
                                            className="w-full rounded-lg p-2.5 text-xs sm:text-sm text-[#F5F2EB] bg-[#0E1118] border border-white/15 focus:outline-none focus:ring-1 focus:ring-[#D4AF37] placeholder-[#7B776E] resize-y"
                                            autoFocus
                                        />
                                        {replyError && (
                                            <p className="text-xs text-red-300">{replyError}</p>
                                        )}
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setReplyingToId(null);
                                                    setReplyError(null);
                                                }}
                                                className="px-3 py-1 rounded-md text-xs text-[#A19B8F] hover:text-[#F5F2EB] transition-colors cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={submittingReplyId === review.id}
                                                className="px-3.5 py-1.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] text-xs font-semibold text-[#0A0B0F] transition-colors cursor-pointer disabled:opacity-60"
                                            >
                                                {submittingReplyId === review.id
                                                    ? "Posting..."
                                                    : "Post Reply"}
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {/* Replies Thread */}
                                {replies.length > 0 && (
                                    <div className="mt-3.5 pl-3.5 border-l-2 border-[#D4AF37]/30 flex flex-col gap-2.5">
                                        {replies.map((reply) => {
                                            const isAuthor = reply.username === review.username;
                                            return (
                                                <div
                                                    key={reply.id}
                                                    className="rounded-md bg-[#0E1118]/90 border border-white/5 px-3 py-2.5"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <Link
                                                                href={`/profile/${reply.username}`}
                                                                prefetch={false}
                                                                className="text-xs font-semibold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors"
                                                            >
                                                                {reply.username}
                                                            </Link>
                                                            {isAuthor && (
                                                                <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                                                                    Author
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-[11px] text-[#7B776E]">
                                                            {new Date(reply.createdAt).toLocaleDateString("en-US", {
                                                                month: "short",
                                                                day: "numeric",
                                                                year: "numeric",
                                                            })}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-xs sm:text-sm text-[#D7D2C8] whitespace-pre-line leading-relaxed">
                                                        {reply.content}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {hasMoreReviews && (
                        <div className="flex justify-center pt-2">
                            <Link
                                href={`/content/${mediaType}/${mediaId}/reviews`}
                                prefetch={false}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#14171F] hover:bg-[#D4AF37] border border-[#D4AF37]/40 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#D4AF37] hover:text-[#0A0B0F] transition-colors shadow-md cursor-pointer"
                            >
                                <span>Load More Reviews ({sortedReviews.length - 3} more)</span>
                                <ArrowRight size={15} />
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
