import Activity from "@/components/profileDropdown/ActivityBar";
import UserReviewsList, { UserReviewEntry } from "@/components/reviewLog/UserReviewsList";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

export default async function Reviews({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getServerSession(authOptions);
    const { id } = await params;
    const decodedUsername = decodeURIComponent(id);

    const targetUser = await prisma.user.findUnique({
        where: { username: decodedUsername },
        select: { id: true, username: true },
    });

    const userId = targetUser?.id || session?.user?.id;
    if (!userId) {
        redirect("/");
    }

    const rawReviews = await prisma.reviews.findMany({
        where: {
            userId,
            content: { not: "" },
        },
        include: {
            media: {
                select: {
                    id: true,
                    title: true,
                    posterPath: true,
                    mediaType: true,
                },
            },
            watchedMovie: {
                select: {
                    liked: true,
                },
            },
        },
        orderBy: { updatedAt: "desc" },
    });

    const reviews: UserReviewEntry[] = rawReviews.map((item) => ({
        id: item.id,
        mediaId: item.mediaId,
        content: item.content,
        rating: item.rating,
        likedCount: item.likedCount,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
        liked: Boolean(item.watchedMovie?.liked),
        media: item.media,
    }));

    return (
        <div className="w-full pb-16">
            <Activity />
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6">
                <div className="flex flex-col">
                    <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>REVIEWS</span>
                        <span>{reviews.length} total</span>
                    </div>
                    <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>

                    <UserReviewsList reviews={reviews} />
                </div>
            </div>
        </div>
    );
}
