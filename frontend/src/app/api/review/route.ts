import { authOptions } from "@/lib/auth";
import { getReviewsForMedia } from "@/lib/fetchReviews";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const mediaId = req.nextUrl.searchParams.get("mediaId")?.trim();
    if (!mediaId) {
        return NextResponse.json({ error: "Missing mediaId" }, { status: 400 });
    }

    try {
        const session = await getServerSession(authOptions);
        const viewerId = session?.user?.id || null;
        const reviews = await getReviewsForMedia(mediaId, viewerId);

        return NextResponse.json(
            { reviews },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (err) {
        console.error("Failed fetching reviews:", err);
        return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
    }
}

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

    const { action, mediaId, title, poster_path, media_type, release_date, content, rating, watchedAt } = await req.json();
    const userId = session.user.id;
    const normalizedMediaType = media_type === "tv" ? "tv" : media_type === "movie" ? "movie" : undefined;
    const normalizedReleaseDate = typeof release_date === "string" && release_date.trim() ? release_date.trim() : undefined;

    let parsedWatchedAt: Date | undefined;
    if (typeof watchedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(watchedAt.trim())) {
        const candidate = new Date(`${watchedAt.trim()}T12:00:00.000Z`);
        if (!Number.isNaN(candidate.getTime())) {
            parsedWatchedAt = candidate;
        }
    }

    if (!mediaId) {
        return NextResponse.json({ error: "Missing mediaId" }, { status: 400 });
    }

    const mediaKey = String(mediaId);

    if (rating !== undefined && rating !== null && !isValidHalfStarRating(rating)) {
        return NextResponse.json({ error: "Rating must be between 0.5 and 5.0 in 0.5 steps" }, { status: 400 });
    }

    const ensureWatched = async (customWatchedAt?: Date) => {
        if (title) {
            await prisma.media.upsert({
                where: { id: mediaKey },
                update: {
                    ...(normalizedMediaType ? { mediaType: normalizedMediaType } : {}),
                    ...(normalizedReleaseDate ? { releaseDate: normalizedReleaseDate } : {}),
                },
                create: {
                    id: mediaKey,
                    title,
                    posterPath: poster_path ?? null,
                    mediaType: normalizedMediaType ?? "movie",
                    releaseDate: normalizedReleaseDate ?? null,
                },
            });
        }

        await prisma.watchlist.deleteMany({
            where: { userId, mediaId: mediaKey },
        });

        return prisma.watchedMovie.upsert({
            where: { userId_mediaId: { userId, mediaId: mediaKey } },
            update: {
                ...(customWatchedAt ? { watchedAt: customWatchedAt } : {}),
            },
            create: {
                userId,
                mediaId: mediaKey,
                ...(customWatchedAt ? { watchedAt: customWatchedAt } : {}),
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
            const watched = await ensureWatched(parsedWatchedAt);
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

            if (normalizedMediaType) {
                revalidatePath(`/content/${normalizedMediaType}/${mediaKey}`);
                revalidatePath(`/content/${normalizedMediaType}/${mediaKey}/reviews`);
            } else {
                revalidatePath(`/content/movie/${mediaKey}`);
                revalidatePath(`/content/movie/${mediaKey}/reviews`);
                revalidatePath(`/content/tv/${mediaKey}`);
                revalidatePath(`/content/tv/${mediaKey}/reviews`);
            }

            return NextResponse.json({
                message: "Review saved successfully",
                id: review.id,
                content: review.content,
                rating: review.rating,
                likedCount: review.likedCount,
                watchedAt: watched.watchedAt.toISOString().slice(0, 10),
                watched: true,
                inWatchlist: false,
            });
        }

        default:
            return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
}
