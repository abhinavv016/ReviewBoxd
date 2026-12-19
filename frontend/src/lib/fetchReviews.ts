import { prisma } from "@/lib/prisma";
import type { ContentReviewItem } from "@/components/contentPage/ReviewsSection";

export async function getReviewsForMedia(
    mediaId: string,
    viewerId?: string | null
): Promise<ContentReviewItem[]> {
    try {
        const rawReviews = await prisma.reviews.findMany({
            where: {
                mediaId: String(mediaId),
                content: { not: "" },
            },
            include: {
                user: { select: { username: true } },
                watchedMovie: { select: { liked: true } },
                replies: {
                    orderBy: { createdAt: "asc" },
                    include: {
                        user: { select: { username: true } },
                    },
                },
                ...(viewerId
                    ? {
                          reviewLikes: {
                              where: { userId: viewerId },
                              select: { id: true },
                          },
                      }
                    : {}),
            },
            orderBy: { updatedAt: "desc" },
        });

        return rawReviews
            .filter((r) => r.content.trim().length > 0)
            .map((r) => {
                const likesForViewer = (r as { reviewLikes?: { id: number }[] }).reviewLikes;
                return {
                    id: r.id,
                    content: r.content,
                    rating: r.rating,
                    updatedAt: r.updatedAt.toISOString(),
                    liked: Boolean(r.watchedMovie?.liked),
                    likedCount: r.likedCount ?? 0,
                    viewerLiked: Boolean(likesForViewer && likesForViewer.length > 0),
                    username: r.user.username,
                    replies: (r.replies || [])
                        .filter((rep) => rep.content.trim().length > 0)
                        .map((rep) => ({
                            id: rep.id,
                            content: rep.content,
                            createdAt: rep.createdAt.toISOString(),
                            username: rep.user.username,
                        })),
                };
            });
    } catch {
        return [];
    }
}
