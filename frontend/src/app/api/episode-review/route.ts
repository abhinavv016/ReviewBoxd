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

export async function GET(req: NextRequest) {
    const tvId = req.nextUrl.searchParams.get("tvId")?.trim();
    const seasonRaw = req.nextUrl.searchParams.get("season")?.trim();
    const episodeRaw = req.nextUrl.searchParams.get("episode")?.trim();

    if (!tvId || !/^\d+$/.test(tvId)) {
        return NextResponse.json({ error: "Invalid tvId" }, { status: 400 });
    }
    if (!seasonRaw || !/^\d+$/.test(seasonRaw)) {
        return NextResponse.json({ error: "Invalid season number" }, { status: 400 });
    }
    const seasonNumber = Number(seasonRaw);

    let episodeNumber: number | undefined;
    if (episodeRaw !== undefined && episodeRaw !== "") {
        if (!/^\d+$/.test(episodeRaw)) {
            return NextResponse.json({ error: "Invalid episode number" }, { status: 400 });
        }
        episodeNumber = Number(episodeRaw);
    }

    try {
        const rows = await prisma.episodeReview.findMany({
            where: {
                tvId,
                seasonNumber,
                ...(episodeNumber !== undefined ? { episodeNumber } : {}),
            },
            include: {
                user: { select: { username: true } },
            },
            orderBy: { updatedAt: "desc" },
        });

        // Compute per-episode stats across all entries for this season
        const statsMap: Record<
            number,
            { avgRating: number | null; ratingCount: number; reviewCount: number }
        > = {};
        const ratingSums: Record<number, { sum: number; count: number }> = {};

        for (const r of rows) {
            if (!statsMap[r.episodeNumber]) {
                statsMap[r.episodeNumber] = {
                    avgRating: null,
                    ratingCount: 0,
                    reviewCount: 0,
                };
            }
            if (r.content.trim().length > 0) {
                statsMap[r.episodeNumber].reviewCount += 1;
            }
            if (typeof r.rating === "number") {
                if (!ratingSums[r.episodeNumber]) {
                    ratingSums[r.episodeNumber] = { sum: 0, count: 0 };
                }
                ratingSums[r.episodeNumber].sum += r.rating;
                ratingSums[r.episodeNumber].count += 1;
            }
        }

        for (const epStr of Object.keys(ratingSums)) {
            const ep = Number(epStr);
            const { sum, count } = ratingSums[ep];
            statsMap[ep].ratingCount = count;
            statsMap[ep].avgRating = count > 0 ? Math.round((sum / count) * 10) / 10 : null;
        }

        const reviews = rows.map((r) => ({
            id: r.id,
            tvId: r.tvId,
            seasonNumber: r.seasonNumber,
            episodeNumber: r.episodeNumber,
            episodeName: r.episodeName,
            content: r.content,
            rating: r.rating,
            username: r.user.username,
            updatedAt: r.updatedAt.toISOString(),
        }));

        return NextResponse.json(
            { reviews, stats: statsMap },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (err) {
        console.error("Failed fetching episode reviews:", err);
        return NextResponse.json({ error: "Failed to fetch episode reviews" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    let body: {
        tvId?: unknown;
        seasonNumber?: unknown;
        episodeNumber?: unknown;
        episodeName?: unknown;
        content?: unknown;
        rating?: unknown;
    };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const tvId = typeof body.tvId === "string" ? body.tvId.trim() : String(body.tvId ?? "").trim();
    const seasonNumber = Number(body.seasonNumber);
    const episodeNumber = Number(body.episodeNumber);
    const episodeName =
        typeof body.episodeName === "string" && body.episodeName.trim()
            ? body.episodeName.trim().slice(0, 200)
            : null;
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const rawRating = body.rating;

    if (!tvId || !/^\d+$/.test(tvId)) {
        return NextResponse.json({ error: "Invalid tvId" }, { status: 400 });
    }
    if (!Number.isInteger(seasonNumber) || seasonNumber < 0) {
        return NextResponse.json({ error: "Invalid seasonNumber" }, { status: 400 });
    }
    if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return NextResponse.json({ error: "Invalid episodeNumber" }, { status: 400 });
    }
    if (content.length > 2000) {
        return NextResponse.json(
            { error: "Review must be 2000 characters or fewer" },
            { status: 400 }
        );
    }

    let rating: number | null = null;
    if (rawRating !== undefined && rawRating !== null) {
        if (!isValidHalfStarRating(rawRating)) {
            return NextResponse.json(
                { error: "Rating must be between 0.5 and 5.0 in 0.5 steps" },
                { status: 400 }
            );
        }
        rating = rawRating;
    }

    if (rating === null && content.length === 0) {
        return NextResponse.json(
            { error: "Please provide a rating or write a review" },
            { status: 400 }
        );
    }

    try {
        const saved = await prisma.episodeReview.upsert({
            where: {
                userId_tvId_seasonNumber_episodeNumber: {
                    userId: session.user.id,
                    tvId,
                    seasonNumber,
                    episodeNumber,
                },
            },
            update: {
                content,
                rating,
                ...(episodeName ? { episodeName } : {}),
                updatedAt: new Date(),
            },
            create: {
                userId: session.user.id,
                tvId,
                seasonNumber,
                episodeNumber,
                episodeName,
                content,
                rating,
            },
            include: {
                user: { select: { username: true } },
            },
        });

        // Reviewing or rating an episode automatically marks it as watched
        await prisma.episodeWatch.upsert({
            where: {
                userId_tvId_seasonNumber_episodeNumber: {
                    userId: session.user.id,
                    tvId,
                    seasonNumber,
                    episodeNumber,
                },
            },
            update: {},
            create: {
                userId: session.user.id,
                tvId,
                seasonNumber,
                episodeNumber,
            },
        });

        return NextResponse.json({
            review: {
                id: saved.id,
                tvId: saved.tvId,
                seasonNumber: saved.seasonNumber,
                episodeNumber: saved.episodeNumber,
                episodeName: saved.episodeName,
                content: saved.content,
                rating: saved.rating,
                username: saved.user.username,
                updatedAt: saved.updatedAt.toISOString(),
            },
            episodeWatched: true,
        });
    } catch (err) {
        console.error("Failed saving episode review:", err);
        return NextResponse.json({ error: "Failed to save episode review" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    const tvId = req.nextUrl.searchParams.get("tvId")?.trim();
    const seasonRaw = req.nextUrl.searchParams.get("season")?.trim();
    const episodeRaw = req.nextUrl.searchParams.get("episode")?.trim();

    if (!tvId || !/^\d+$/.test(tvId)) {
        return NextResponse.json({ error: "Invalid tvId" }, { status: 400 });
    }
    if (!seasonRaw || !/^\d+$/.test(seasonRaw)) {
        return NextResponse.json({ error: "Invalid season number" }, { status: 400 });
    }
    if (!episodeRaw || !/^\d+$/.test(episodeRaw)) {
        return NextResponse.json({ error: "Invalid episode number" }, { status: 400 });
    }

    try {
        await prisma.episodeReview.deleteMany({
            where: {
                userId: session.user.id,
                tvId,
                seasonNumber: Number(seasonRaw),
                episodeNumber: Number(episodeRaw),
            },
        });

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("Failed deleting episode review:", err);
        return NextResponse.json({ error: "Failed to delete episode review" }, { status: 500 });
    }
}
