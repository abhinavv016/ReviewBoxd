import Image from "next/image";
import Activity from "@/components/profileDropdown/ActivityBar";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";

interface WatchedMediaPageProps {
    usernameParam: string;
    pageParam?: string;
    mediaType: "movie" | "tv";
    heading: string;
    emptyText: string;
    unitLabel: string;
    basePath: "/movie" | "/series";
}

export default async function WatchedMediaPage({
    usernameParam,
    pageParam,
    mediaType,
    heading,
    emptyText,
    unitLabel,
    basePath,
}: WatchedMediaPageProps) {
    const session = await getServerSession(authOptions);
    const username = decodeURIComponent(usernameParam);

    const targetUser = await prisma.user.findUnique({
        where: { username },
        select: { id: true, username: true },
    });

    const userId = targetUser?.id || session?.user?.id;
    if (!userId) {
        redirect("/");
    }

    const displayUsername = targetUser?.username || session?.user?.username || username;
    const rawPage = Number(pageParam);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
    const limit = 40;
    const skip = (page - 1) * limit;

    const whereClause = {
        userId,
        media: { mediaType },
    };

    const [recentWatched, totalCount] = await Promise.all([
        prisma.watchedMovie.findMany({
            where: whereClause,
            include: { media: true },
            orderBy: { watchedAt: "desc" },
            skip,
            take: limit,
        }),
        prisma.watchedMovie.count({
            where: whereClause,
        }),
    ]);

    const hasNextPage = skip + limit < totalCount;
    const hasPrevPage = page > 1;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    return (
        <div className="w-full pb-16">
            <Activity />
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6">
                <div className="flex flex-col">
                    <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>{heading}</span>
                        <span>{totalCount} total</span>
                    </div>
                    <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>

                    {recentWatched.length === 0 ? (
                        <p className="text-sm text-[#A19B8F] py-12 text-center">{emptyText}</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3 mt-6">
                                {recentWatched.map((item, index) => {
                                    const posterSrc = getTmdbImageUrl(item.media.posterPath, "w342");

                                    return (
                                        <Link key={item.id} href={`/content/${mediaType}/${item.media.id}`} prefetch={false}>
                                            <div className="relative w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-transform hover:scale-105">
                                                {posterSrc ? (
                                                    <Image
                                                        src={posterSrc}
                                                        alt={item.media.title}
                                                        fill
                                                        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 16vw, 12vw"
                                                        priority={index < 8}
                                                        loading={index < 8 ? undefined : "lazy"}
                                                        placeholder="blur"
                                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                                        unoptimized={!isTmdbUrl(posterSrc)}
                                                        className="object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                                        {item.media.title}
                                                    </div>
                                                )}
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>

                            <div className="flex justify-center items-center mt-8 text-xs sm:text-sm text-[#A19B8F]">
                                <span>
                                    Page {page} of {totalPages}
                                </span>
                                <span className="mx-2">•</span>
                                <span>
                                    {totalCount} total {unitLabel}
                                </span>
                            </div>
                        </>
                    )}
                </div>

                {recentWatched.length > 0 && totalPages > 1 && (
                    <div className="flex justify-between items-center mt-6">
                        <Link
                            href={`${basePath}/${encodeURIComponent(displayUsername)}?page=${page - 1}`}
                            className={`bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </Link>

                        <span className="text-xs sm:text-sm text-[#A19B8F]">
                            Page {page} of {totalPages}
                        </span>

                        <Link
                            href={`${basePath}/${encodeURIComponent(displayUsername)}?page=${page + 1}`}
                            className={`bg-[#1B1F2A] text-[#F5F2EB] border border-[#D4AF37]/30 rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-[#D4AF37] hover:text-[#0A0B0F] transition ${
                                !hasNextPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            Next →
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
