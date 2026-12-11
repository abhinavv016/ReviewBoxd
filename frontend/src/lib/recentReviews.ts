import { prisma } from "@/lib/prisma";

export async function getRecentReviews() {
    try {
        const recentReviews = await prisma.reviews.findMany({
            where: {
                content: { not: "" },
            },
            orderBy: { createdAt: "desc" },
            distinct: ["mediaId"],
            take: 5,
            select: {
                media: {
                    select: {
                        id: true,
                        title: true,
                        posterPath: true,
                        mediaType: true,
                    },
                },
            },
        });

        return recentReviews;
    } catch {
        return [];
    }
}