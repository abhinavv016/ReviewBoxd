import { prisma } from "@/lib/prisma";

export interface RecentReviewCardItem {
    id: number;
    mediaId: string;
    title: string;
    posterPath: string | null;
    mediaType: "movie" | "tv";
    releaseDate: string | null;
    content: string;
    rating: number | null;
    liked: boolean;
    updatedAt: string;
    username: string;
    profileImage: string | null;
}

export async function getRecentReviews(): Promise<RecentReviewCardItem[]> {
    try {
        const recentReviews = await prisma.reviews.findMany({
            where: {
                content: { not: "" },
            },
            orderBy: { updatedAt: "desc" },
            distinct: ["mediaId"],
            take: 6,
            select: {
                id: true,
                content: true,
                rating: true,
                updatedAt: true,
                user: {
                    select: {
                        username: true,
                        profileImage: true,
                    },
                },
                watchedMovie: {
                    select: {
                        liked: true,
                    },
                },
                media: {
                    select: {
                        id: true,
                        title: true,
                        posterPath: true,
                        mediaType: true,
                        releaseDate: true,
                    },
                },
            },
        });

        return recentReviews
            .filter((r) => r.content.trim().length > 0)
            .map((r) => ({
                id: r.id,
                mediaId: r.media.id.toString(),
                title: r.media.title,
                posterPath: r.media.posterPath,
                mediaType: r.media.mediaType === "tv" ? "tv" : "movie",
                releaseDate: r.media.releaseDate,
                content: r.content.trim(),
                rating: r.rating,
                liked: Boolean(r.watchedMovie?.liked),
                updatedAt: r.updatedAt.toISOString(),
                username: r.user.username,
                profileImage: r.user.profileImage,
            }));
    } catch {
        return [];
    }
}
