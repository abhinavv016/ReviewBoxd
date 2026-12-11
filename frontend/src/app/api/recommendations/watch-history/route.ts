import axios from "axios";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
    BACKEND_URL,
    formatPosterUrl,
    handleBackendAxiosError,
    normalizeMediaType,
} from "@/lib/askAiServer";

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const userId = session.user.id;
    const refreshVariation = Number(req.nextUrl.searchParams.get("refresh") || 0) || 0;

    try {
        const [watchedRows, highRatings, watchlistRows] = await Promise.all([
            prisma.watchedMovie.findMany({
                where: { userId },
                include: {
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
                orderBy: { watchedAt: "desc" },
            }),
            prisma.reviews.findMany({
                where: {
                    userId,
                    rating: { gt: 3 },
                },
                select: {
                    mediaId: true,
                    rating: true,
                },
            }),
            prisma.watchlist.findMany({
                where: { userId },
                select: {
                    mediaId: true,
                    mediaType: true,
                },
            }),
        ]);

        const ratingByMediaId = new Map<string, number>();
        for (const r of highRatings) {
            if (typeof r.rating === "number" && r.rating > 3) {
                ratingByMediaId.set(r.mediaId, r.rating);
            }
        }

        const excludeSet = new Set<string>();
        const seedTitles: Array<{
            id: string;
            title: string;
            posterPath: string | null;
            mediaType: "movie" | "tv";
            releaseDate: string | null;
            rating: number;
        }> = [];

        for (const row of watchedRows) {
            const mediaType = normalizeMediaType(row.media.mediaType);
            excludeSet.add(`${mediaType}:${row.mediaId}`);

            const rating = ratingByMediaId.get(row.mediaId);
            if (typeof rating === "number" && rating > 3 && seedTitles.length < 10) {
                seedTitles.push({
                    id: row.media.id,
                    title: row.media.title,
                    posterPath: formatPosterUrl(row.media.posterPath),
                    mediaType,
                    releaseDate: row.media.releaseDate,
                    rating,
                });
            }
        }

        for (const wl of watchlistRows) {
            excludeSet.add(`${normalizeMediaType(wl.mediaType)}:${wl.mediaId}`);
        }

        if (seedTitles.length === 0) {
            return NextResponse.json({
                success: true,
                seedTitles: [],
                recommendations: [],
                emptyReason: "no-qualifying-history",
            });
        }

        const backendRes = await axios.post(
            `${BACKEND_URL}/api/recommendations/watch-history`,
            {
                userId,
                seeds: seedTitles.map((s) => ({
                    id: s.id,
                    title: s.title,
                    mediaType: s.mediaType,
                    rating: s.rating,
                })),
                excludeIds: Array.from(excludeSet),
                refreshVariation,
            },
            { timeout: 45000 }
        );

        return NextResponse.json({
            success: true,
            seedTitles,
            recommendations: backendRes.data?.recommendations || [],
        });
    } catch (err) {
        return handleBackendAxiosError(err, "Failed to generate watch history recommendations");
    }
}
