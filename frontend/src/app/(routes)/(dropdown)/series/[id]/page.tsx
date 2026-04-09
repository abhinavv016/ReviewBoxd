import Activity from "@/components/profileDropdown/ActivityBar";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";

interface FilmsPageProps {
    params: { id: string };
    searchParams: { page?: string };
}

export default async function Series({ params, searchParams }: FilmsPageProps) {
    const session = await getServerSession(authOptions);

    if (!session?.user?.username) {
        redirect("/login");
    }

    const username = params.id;
    const page = Number(searchParams.page) || 1;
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
    const totalPages = Math.ceil(totalCount / limit);

    return (
        <>
            <Activity />
            <div className="px-75 mt-5">
                <div className="flex flex-col p-4">
                    <div className="text-[#8898A9] text-base font-medium">WATCHED</div>
                    <div className="h-px w-full max-w-[1440px] bg-[#99A9BB]"></div>
                    {recentWatched.length === 0 ? (
                        <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                    ) : (
                        <><div className="grid grid-cols-7 mt-3 gap-3">
                            {recentWatched.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/content/movie/${item.media.id}`}>
                                    <div
                                        className="w-full h-full rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer"
                                    >
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                            alt={item.media.title}
                                            className="w-full h-full object-cover rounded-sm" />
                                    </div>
                                </Link>

                            ))}
                        </div>
                        <div className="flex justify-center items-center mt-6 text-xs sm:text-sm text-[#8898A9]">
                            <span>Page {page} of {totalPages}</span>
                            <span className="mx-2">•</span>
                            <span>{totalCount} total movies</span>
                        </div>
                    </>
                    )}
                </div>
            </div>

            {recentWatched.length > 0 && (
                <div className="flex justify-center px-4 sm:px-6 mt-8 mb-10">
                    <div className="w-full max-w-7xl flex justify-between items-center gap-4">
                        <Link
                            href={`/films/${username}?page=${page - 1}`}
                            className={`bg-white text-black rounded-sm px-3 sm:px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-300 transition ${
                                !hasPrevPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            ← Previous
                        </Link>

                        {/* Page Indicator */}
                        <div className="hidden sm:block text-white text-xs md:text-sm">
                            <span className="text-[#8898A9]">Page</span> <span className="font-bold">{page}</span> <span className="text-[#8898A9]">of</span> <span className="font-bold">{totalPages}</span>
                        </div>

                        <Link
                            href={`/films/${username}?page=${page + 1}`}
                            className={`bg-white text-black rounded-sm px-3 sm:px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-300 transition ${
                                !hasNextPage ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
                            }`}
                        >
                            Next →
                        </Link>
                    </div>
                </div>
            )}
        </>
    );
}