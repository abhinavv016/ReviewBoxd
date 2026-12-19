import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    let body: { reviewId?: unknown; content?: unknown };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const reviewId = Number(body?.reviewId);
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return NextResponse.json({ error: "Invalid reviewId" }, { status: 400 });
    }

    if (!content) {
        return NextResponse.json({ error: "Reply cannot be empty" }, { status: 400 });
    }

    if (content.length > 1000) {
        return NextResponse.json(
            { error: "Reply must be 1000 characters or fewer" },
            { status: 400 }
        );
    }

    try {
        const targetReview = await prisma.reviews.findUnique({
            where: { id: reviewId },
            select: {
                id: true,
                mediaId: true,
                media: { select: { mediaType: true } },
            },
        });

        if (!targetReview) {
            return NextResponse.json({ error: "Review not found" }, { status: 404 });
        }

        const created = await prisma.reviewReply.create({
            data: {
                reviewId,
                userId: session.user.id,
                content,
            },
            include: {
                user: { select: { username: true } },
            },
        });

        const mediaType = targetReview.media?.mediaType === "tv" ? "tv" : "movie";
        revalidatePath(`/content/${mediaType}/${targetReview.mediaId}`);
        revalidatePath(`/content/${mediaType}/${targetReview.mediaId}/reviews`);

        return NextResponse.json(
            {
                reply: {
                    id: created.id,
                    content: created.content,
                    createdAt: created.createdAt.toISOString(),
                    username: created.user.username,
                },
            },
            { status: 201 }
        );
    } catch (err) {
        console.error("Failed creating review reply:", err);
        return NextResponse.json({ error: "Failed to post reply" }, { status: 500 });
    }
}
