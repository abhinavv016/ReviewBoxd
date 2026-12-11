import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

function isValidHalfStarRating(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0.5 &&
        value <= 5 &&
        Math.round(value * 2) === value * 2
    );
}

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    const { action, mediaId, title, poster_path, media_type, content, rating } = await req.json();
    const userId = session.user.id;
    const normalizedMediaType = media_type === "tv" ? "tv" : media_type === "movie" ? "movie" : undefined;

    if (!mediaId) {
        return NextResponse.json({ error: "Missing mediaId" }, { status: 400 });
    }

    const mediaKey = String(mediaId);

    if (rating !== undefined && rating !== null && !isValidHalfStarRating(rating)) {
        return NextResponse.json({ error: "Rating must be between 0.5 and 5.0 in 0.5 steps" }, { status: 400 });
    }

    const ensureWatched = async () => {
        if (title) {
            await prisma.media.upsert({
                where: { id: mediaKey },
                update: {
                    ...(normalizedMediaType ? { mediaType: normalizedMediaType } : {}),
                },
                create: {
                    id: mediaKey,
                    title,
                    posterPath: poster_path ?? null,
                    mediaType: normalizedMediaType ?? "movie",
                },
            });
        }

        await prisma.watchlist.deleteMany({
            where: { userId, mediaId: mediaKey },
        });

        return prisma.watchedMovie.upsert({
            where: { userId_mediaId: { userId, mediaId: mediaKey } },
            update: {},
            create: {
                userId,
                mediaId: mediaKey,
            },
        });
    };

    switch (action) {
        case "toggleLike": {
            const watched = await prisma.watchedMovie.findUnique({
                where: { userId_mediaId: { userId, mediaId: mediaKey } },
            });
            if (!watched) {
                return NextResponse.json(
                    { error: "You must watch this title before loving it" },
                    { status: 403 }
                );
            }
            const updated = await prisma.watchedMovie.update({
                where: { userId_mediaId: { userId, mediaId: mediaKey } },
                data: { liked: !watched.liked },
            });

            return NextResponse.json({ liked: updated.liked });
        }

        case "saveRating": {
            if (rating === null) {
                const existingReview = await prisma.reviews.findUnique({
                    where: { userId_mediaId: { userId, mediaId: mediaKey } },
                });
                if (existingReview) {
                    await prisma.reviews.update({
                        where: { userId_mediaId: { userId, mediaId: mediaKey } },
                        data: { rating: null, updatedAt: new Date() },
                    });
                }
                const watched = await prisma.watchedMovie.findUnique({
                    where: { userId_mediaId: { userId, mediaId: mediaKey } },
                });
                return NextResponse.json({
                    rating: null,
                    watched: Boolean(watched),
                });
            }

            const watched = await ensureWatched();
            const review = await prisma.reviews.upsert({
                where: { userId_mediaId: { userId, mediaId: mediaKey } },
                update: {
                    rating,
                    watchedMovieId: watched.id,
                    updatedAt: new Date(),
                },
                create: {
                    userId,
                    mediaId: mediaKey,
                    watchedMovieId: watched.id,
                    content: "",
                    rating,
                },
            });

            return NextResponse.json({
                rating: review.rating,
                watched: true,
                inWatchlist: false,
            });
        }

        case "saveReview": {
            const watched = await ensureWatched();
            const review = await prisma.reviews.upsert({
                where: { userId_mediaId: { userId, mediaId: mediaKey } },
                update: {
                    content: content ?? undefined,
                    rating: rating !== undefined ? rating : undefined,
                    watchedMovieId: watched.id,
                    updatedAt: new Date(),
                },
                create: {
                    userId,
                    mediaId: mediaKey,
                    watchedMovieId: watched.id,
                    content: content ?? "",
                    rating: rating ?? null,
                },
            });

            return NextResponse.json({
                message: "Review saved successfully",
                content: review.content,
                rating: review.rating,
                watched: true,
                inWatchlist: false,
            });
        }

        default:
            return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
}
