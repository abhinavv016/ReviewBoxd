import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    let body: { reviewId?: unknown };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const reviewId = Number(body?.reviewId);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return NextResponse.json({ error: "Invalid reviewId" }, { status: 400 });
    }

    const userId = session.user.id;

    try {
        const result = await prisma.$transaction(async (tx) => {
            const targetReview = await tx.reviews.findUnique({
                where: { id: reviewId },
                select: { id: true },
            });

            if (!targetReview) {
                return null;
            }

            const existingLike = await tx.reviewLike.findUnique({
                where: {
                    reviewId_userId: { reviewId, userId },
                },
                select: { id: true },
            });

            let liked: boolean;
            if (existingLike) {
                await tx.reviewLike.delete({
                    where: { id: existingLike.id },
                });
                liked = false;
            } else {
                await tx.reviewLike.create({
                    data: { reviewId, userId },
                });
                liked = true;
            }

            const likedCount = await tx.reviewLike.count({
                where: { reviewId },
            });

            await tx.reviews.update({
                where: { id: reviewId },
                data: { likedCount },
            });

            return { liked, likedCount };
        });

        if (!result) {
            return NextResponse.json({ error: "Review not found" }, { status: 404 });
        }

        return NextResponse.json(result);
    } catch (err) {
        console.error("Failed toggling review like:", err);
        return NextResponse.json({ error: "Failed to toggle review like" }, { status: 500 });
    }
}
