import OptionsIcon from "@/icons/OptionsIcon";
import UserIcon from "@/icons/UserIcon";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import Link from "next/link";
import Activity from "@/components/profileDropdown/ActivityBar";

export default async function Profile({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    await params; // resolve params for Next.js 15
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const username = session?.user?.username || "Guest";

    const [
        recentWatched,
        recentReviewed,
        moviesList,
        seriesList,
        moviesCount,
        seriesCount,
        diaryMovie,
        reviewsCount
    ] = await Promise.all([
        prisma.watchedMovie.findMany({
            where: { userId },
            include: { media: true },
            orderBy: { watchedAt: "desc" },
            take: 3,
        }),

        prisma.reviews.findMany({
            where: { userId, content: { not: "" } },
            include: { media: true },
            orderBy: { updatedAt: "desc" },
            take: 3,
        }),

        prisma.watchlist.findMany({
            where: { userId, mediaType: "movie" },
            include: { media: true },
            take: 5,
        }),

        prisma.watchlist.findMany({
            where: { userId, mediaType: "tv" },
            include: { media: true },
            take: 5,
        }),

        prisma.watchlist.count({
            where: { userId, mediaType: "movie" },
        }),

        prisma.watchlist.count({
            where: { userId, mediaType: "tv" },
        }),

        prisma.reviews.findMany({
            where: { userId },
            include: { media: true },
            orderBy: { createdAt: "desc" },
            take: 10,
        }),

        prisma.reviews.count({
            where: { userId, content: { not: "" } }
        })
    ]);

    return (
        <div className="w-full text-[#F5F2EB] pb-16">
            <Activity />

            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6 sm:mt-10">
                {/* Profile User Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#14171F]/90 border border-[#D4AF37]/20 p-4 sm:p-6 rounded-lg">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-full bg-[#1B1F2A] flex items-center justify-center border-2 border-[#D4AF37]/40">
                            <UserIcon size={40} />
                        </div>
                        <div>
                            <h1 className="font-bold text-2xl sm:text-3xl text-[#F5F2EB]">
                                {username}
                            </h1>
                            <p className="text-xs sm:text-sm text-[#A19B8F] mt-0.5">
                                Reviewboxd Member
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            className="bg-[#1B1F2A] hover:bg-[#D4AF37] hover:text-[#0A0B0F] border border-[#D4AF37]/30 text-xs font-bold rounded-md py-2 px-3.5 transition-colors cursor-pointer"
                        >
                            EDIT PROFILE
                        </button>
                        <button type="button" className="p-2 text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer">
                            <OptionsIcon />
                        </button>
                    </div>
                </div>

                {/* Two-Column Responsive Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
                    {/* Left Column: Recent Activity & Reviews (col 1-7) */}
                    <div className="lg:col-span-7 flex flex-col gap-8">
                        {/* Recent Activity */}
                        <div>
                            <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase mb-2">
                                <span>RECENT ACTIVITY</span>
                                <Link className="text-[#D4AF37] hover:underline text-xs" href={`/movie/${username}`}>
                                    ALL
                                </Link>
                            </div>
                            <div className="h-px w-full bg-[#D4AF37]/20 mb-3"></div>

                            {recentWatched.length === 0 ? (
                                <p className="text-sm text-[#A19B8F] py-4">No recent activity yet.</p>
                            ) : (
                                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                                    {recentWatched.map((item) => {
                                        const mediaType = item.media.mediaType === "tv" ? "tv" : "movie";
                                        return (
                                            <Link key={item.id} href={`/content/${mediaType}/${item.media.id}`}>
                                                <div className="w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-transform hover:scale-105">
                                                    <img
                                                        src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                        alt={item.media.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Recent Reviews */}
                        <div>
                            <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase mb-2">
                                <span>RECENT REVIEWS</span>
                                <Link className="text-[#D4AF37] hover:underline text-xs" href={`/reviews/${username}`}>
                                    MORE
                                </Link>
                            </div>
                            <div className="h-px w-full bg-[#D4AF37]/20 mb-4"></div>

                            {recentReviewed.length === 0 ? (
                                <p className="text-sm text-[#A19B8F] py-4">No reviews yet.</p>
                            ) : (
                                <div className="flex flex-col gap-4">
                                    {recentReviewed.map((item) => {
                                        const mediaType = item.media.mediaType === "tv" ? "tv" : "movie";
                                        return (
                                            <div key={item.id} className="flex gap-4 p-3 bg-[#14171F]/80 rounded-lg border border-white/10">
                                                <Link
                                                    href={`/content/${mediaType}/${item.mediaId}`}
                                                    className="w-20 sm:w-28 aspect-[2/3] shrink-0 rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer"
                                                >
                                                    <img
                                                        src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                        alt={item.media.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </Link>

                                                <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                                                    <div>
                                                        <Link
                                                            href={`/content/${mediaType}/${item.mediaId}`}
                                                            className="text-base sm:text-lg font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors line-clamp-1"
                                                        >
                                                            {item.media.title}
                                                        </Link>
                                                        <p className="text-xs text-[#A19B8F] mt-0.5">
                                                            Watched on {item.createdAt.toDateString()}
                                                        </p>
                                                        <p className="mt-2 text-xs sm:text-sm text-[#D7D2C8] line-clamp-3 leading-relaxed">
                                                            &ldquo;{item.content}&rdquo;
                                                        </p>
                                                    </div>

                                                    <div className="text-xs text-[#A19B8F] mt-2 font-medium">
                                                        ❤️ {item.likedCount || 0} Likes
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Watchlists & Diary (col 8-12) */}
                    <div className="lg:col-span-5 flex flex-col gap-8">
                        {/* Movies Watchlist */}
                        <div>
                            <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase mb-2">
                                <Link className="hover:text-[#D4AF37] transition-colors" href={`/watchlist/${username}`}>
                                    MOVIES WATCHLIST
                                </Link>
                                <span className="bg-[#1B1F2A] border border-[#D4AF37]/25 px-2 py-0.5 rounded text-xs text-[#D4AF37]">{moviesCount}</span>
                            </div>
                            <div className="h-px w-full bg-[#D4AF37]/20 mb-3"></div>

                            {moviesList.length === 0 ? (
                                <p className="text-sm text-[#A19B8F] py-2">No movies in watchlist.</p>
                            ) : (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                                    {moviesList.map((item) => (
                                        <Link key={item.id} href={`/content/movie/${item.media.id}`}>
                                            <div className="w-full aspect-[2/3] rounded-md border border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer">
                                                <img
                                                    src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                    alt={item.media.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Series Watchlist */}
                        <div>
                            <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase mb-2">
                                <Link className="hover:text-[#D4AF37] transition-colors" href={`/watchlist/${username}`}>
                                    SERIES WATCHLIST
                                </Link>
                                <span className="bg-[#1B1F2A] border border-[#D4AF37]/25 px-2 py-0.5 rounded text-xs text-[#D4AF37]">{seriesCount}</span>
                            </div>
                            <div className="h-px w-full bg-[#D4AF37]/20 mb-3"></div>

                            {seriesList.length === 0 ? (
                                <p className="text-sm text-[#A19B8F] py-2">No series in watchlist.</p>
                            ) : (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                                    {seriesList.map((item) => (
                                        <Link key={item.id} href={`/content/tv/${item.media.id}`}>
                                            <div className="w-full aspect-[2/3] rounded-md border border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer">
                                                <img
                                                    src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                    alt={item.media.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Diary */}
                        <div>
                            <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase mb-2">
                                <Link className="hover:text-[#D4AF37] transition-colors" href={`/diary/${username}`}>
                                    DIARY
                                </Link>
                                <span className="bg-[#1B1F2A] border border-[#D4AF37]/25 px-2 py-0.5 rounded text-xs text-[#D4AF37]">{reviewsCount}</span>
                            </div>
                            <div className="h-px w-full bg-[#D4AF37]/20 mb-3"></div>

                            {diaryMovie.length === 0 ? (
                                <p className="text-sm text-[#A19B8F] py-2">No diary entries yet.</p>
                            ) : (
                                <div className="flex flex-col divide-y divide-white/5 text-xs sm:text-sm text-[#D7D2C8]">
                                    {diaryMovie.map((item) => (
                                        <div key={item.id} className="flex justify-between py-2 gap-2">
                                            <span className="text-[#A19B8F] shrink-0">
                                                {item.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                            <span className="font-medium text-[#F5F2EB] truncate text-right">
                                                {item.media.title}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
