import Activity from "@/components/profileDropdown/ActivityBar";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";

interface SeriesPageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string }>;
}

export default async function Series({ params, searchParams }: SeriesPageProps) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.username) {
        redirect("/login");
    }

    const { id: username } = await params;
    const resolvedSearchParams = await searchParams;
    const page = Number(resolvedSearchParams.page) || 1;
    const limit = 14;
    const skip = (page - 1) * limit;

    const recentWatched = await prisma.watchedMovie.findMany({
        where: { userId: session.user.id },
        include: { media: true },
        orderBy: { watchedAt: "desc" },
        skip,
        take: limit,
    });

    const totalCount = await prisma.watchedMovie.count({
        where: { userId: session.user.id },
    });

    const hasNextPage = skip + limit < totalCount;
    const hasPrevPage = page > 1;
    const totalPages = Math.ceil(totalCount / limit) || 1;

    return (
        <div className="w-full pb-16">
            <Activity />
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 mt-6">
                <div className="flex flex-col">
                    <div className="flex justify-between items-center text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>WATCHED SERIES</span>
                        <span>{totalCount} total</span>
                    </div>
                    <div className="h-px w-full bg-[#99A9BB]/30 mt-2"></div>

                    {recentWatched.length === 0 ? (
                        <p className="text-sm text-[#8898A9] py-12 text-center">No watched series yet.</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4 mt-6">
                                {recentWatched.map((item) => (
                                    <Link key={item.id} href={`/content/tv/${item.media.id}`}>
                                        <div className="w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer transition-transform hover:scale-105">
                                            {item.media.posterPath ? (
                                                <img
                                                    src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                    alt={item.media.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-slate-400">
                                                    {item.media.title}
                                                </div>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            <div className="flex justify-center items-center mt-8 text-xs sm:text-sm text-[#8898A9]">
                                <span>Page {page} of {totalPages}</span>
                                <span className="mx-2">•</span>
                                <span>{totalCount} total series</span>
                            </div>
                        </>
                    )}
                </div>

                {recentWatched.length > 0 && totalPages > 1 && (
                    <div className="flex justify-between items-center mt-6">
                        <Link
                            href={`/series/${username}?page=${page - 1}`}
                            className={`bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </Link>

                        <span className="text-xs sm:text-sm text-slate-400">
                            Page {page} of {totalPages}
                        </span>

                        <Link
                            href={`/series/${username}?page=${page + 1}`}
                            className={`bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition ${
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