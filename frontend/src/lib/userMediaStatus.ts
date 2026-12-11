import { prisma } from "@/lib/prisma";

export interface UserMediaStatus {
    watched: boolean;
    liked: boolean;
    inWatchlist: boolean;
    rating: number | null;
    reviewContent: string;
    watchedAt: string | null;
}

export async function getUserMediaStatus(
    userId: string | undefined,
    mediaId: string
): Promise<UserMediaStatus> {
    if (!userId) {
        return {
            watched: false,
            liked: false,
            inWatchlist: false,
            rating: null,
            reviewContent: "",
            watchedAt: null,
        };
    }

    const mediaKey = String(mediaId);
    const [watchedRow, watchlistRow, reviewRow] = await Promise.all([
        prisma.watchedMovie.findUnique({
            where: { userId_mediaId: { userId, mediaId: mediaKey } },
            select: { liked: true, watchedAt: true },
        }),
        prisma.watchlist.findUnique({
            where: { userId_mediaId: { userId, mediaId: mediaKey } },
            select: { id: true },
        }),
        prisma.reviews.findUnique({
            where: { userId_mediaId: { userId, mediaId: mediaKey } },
            select: { rating: true, content: true },
        }),
    ]);

    return {
        watched: Boolean(watchedRow),
        liked: Boolean(watchedRow?.liked),
        inWatchlist: Boolean(watchlistRow),
        rating: reviewRow?.rating ?? null,
        reviewContent: reviewRow?.content ?? "",
        watchedAt: watchedRow?.watchedAt
            ? watchedRow.watchedAt.toISOString().slice(0, 10)
            : null,
    };
}
