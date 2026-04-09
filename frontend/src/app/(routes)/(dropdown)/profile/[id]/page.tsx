import OptionsIcon from "@/icons/OptionsIcon";
import UserIcon from "@/icons/UserIcon";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import Link from "next/link";

export default async function Profile() {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    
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
            where: { userId },
            include: { media: true },
            orderBy: { createdAt: "desc" },
            take: 3,
        }),

        prisma.watchlist.findMany({
            where: { userId, mediaType: "movie" },
            include: { media: true },
            take: 4,
        }),

        prisma.watchlist.findMany({
            where: { userId, mediaType: "tv" },
            include: { media: true },
            take: 4,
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
            where: { userId }
        })
    ]);

    return (
        <div className="flex flex-col px-75 text-white mt-10">
            <div className="flex items-center">
                <UserIcon size={100} />
                <div className="font-bold ml-10 text-3xl">
                    {session?.user?.username || "Guest"}
                </div>

                <button className="bg-slate-700 text-xs font-bold rounded-sm h-10 px-3 ml-5">
                    EDIT PROFILE
                </button>

                <div className="ml-10">
                    <OptionsIcon />
                </div>
            </div>

            <div className="mt-5 border-2 border-slate-400 p-4 rounded-md w-[850px]">
                <div className="flex gap-7 justify-center">
                    <Link className="hover:text-blue-400" href={`/profile/${session?.user?.username}`}>Profile</Link>
                    <Link className="hover:text-blue-400" href={`/films/${session?.user?.username}`}>Films</Link>
                    <Link className="hover:text-blue-400" href={`/diary/${session?.user?.username}`}>Diary</Link>
                    <Link className="hover:text-blue-400" href={`/reviews/${session?.user?.username}`}>Reviews</Link>
                    <Link className="hover:text-blue-400" href={`/watchlist/${session?.user?.username}`}>Watchlist</Link>

                </div>
            </div>

            <div className="flex gap-7">
                <div>

                    <div className="mt-10">
                        <div className="flex justify-between text-[#8898A9] text-base font-medium">
                            <p>RECENT ACTIVITY</p>
                            <Link className="hover:text-blue-400 mr-2 text-sm" href={`/films/${session?.user.username}`}>ALL</Link>
                        </div>
                        <div className="h-px w-140 max-w-6xl bg-[#99A9BB]"></div>

                        {recentWatched.length === 0 ? (
                            <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                        ) : (
                            <div className="mt-2 grid grid-cols-3 gap-5">
                                {recentWatched.map((item) => (
                                    <div
                                        key={item.id}
                                        className="w-[150px] h-[230px] rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer"
                                    >
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                            alt={item.media.title}
                                            className="w-full h-full object-cover rounded-md"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="mt-10">
                        <div className="flex justify-between text-[#8898A9] text-base font-medium">
                            <p>RECENT REVIEWS</p>
                            <Link className="hover:text-blue-400 mr-2 text-sm" href={`/reviews/${session?.user.username}`}>MORE</Link>
                        </div>
                        <div className="h-px w-140 max-w-6xl bg-[#99A9BB]"></div>

                        {recentReviewed.length === 0 ? (
                            <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                        ) : (
                            <div className="flex flex-col mt-2 gap-5">
                                {recentReviewed.map((item) => (
                                    <Link key={item.id} className="flex flex-col" href={`/content/movie/${item.mediaId}`}>
                                        <div className="flex w-[150px] h-[230px] rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer relative">
                                            <img
                                                src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                                alt={item.media.title}
                                                className="w-full h-full object-cover rounded-md"
                                            />
                                        </div>

                                        <div className="flex flex-col absolute ml-40 text-slate-400">
                                            <p className="text-2xl font-extrabold mt-1">{item.media.title}</p>
                                            <p className="text-sm">Watched on {(item.createdAt).toDateString()}</p>
                                            <p className="mt-5">- {item.content}</p>
                                            <p className="mt-20">{item.likedCount} Likes</p>
                                        </div>

                                        <div className="h-px w-140 bg-[#99A9BB] mt-3"></div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div>
                    <div className="mt-10">
                        <div className="flex justify-between text-[#8898A9] text-base font-medium">
                            <Link
                                className="hover:text-blue-400"
                                href={`/watchlist/${session?.user?.username}`}>
                                MOVIES WATCHLIST
                            </Link>
                            <div className="px-4">{moviesCount}</div>
                        </div>
                        <div className="h-px w-65 max-w-6xl bg-[#99A9BB]"></div>
                        {moviesList.length === 0 ? (
                            <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                        ) : (
                            <div className="mt-2 grid grid-cols-5">
                                {moviesList.map((item) => (
                                    <div
                                        key={item.id}
                                        className="w-[100px] h-[150px] rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer"
                                    >
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                            alt={item.media.title}
                                            className="w-full h-full object-cover rounded-md"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="mt-10">
                        <div className="flex justify-between text-[#8898A9] text-base font-medium">
                            <Link
                                className="hover:text-blue-400"
                                href={`/watchlist/${session?.user?.username}`}>
                                SERIES WATCHLIST
                            </Link>
                            <div className="px-4">{seriesCount}</div>
                        </div>
                        <div className="h-px w-65 max-w-6xl bg-[#99A9BB]"></div>
                        {seriesList.length === 0 ? (
                            <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                        ) : (
                            <div className="mt-2 grid grid-cols-5">
                                {seriesList.map((item) => (
                                    <div
                                        key={item.id}
                                        className="w-[100px] h-[150px] rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer"
                                    >
                                        <img
                                            src={`https://image.tmdb.org/t/p/w500${item.media.posterPath}`}
                                            alt={item.media.title}
                                            className="w-full h-full object-cover rounded-md"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="mt-10">
                        <div className="flex justify-between text-[#8898A9] text-base font-medium">
                            <Link
                                className="hover:text-blue-400"
                                href={`/watchlist/${session?.user?.username}`}>
                                DIARY
                            </Link>
                            <div className="px-4">{reviewsCount}</div>
                        </div>
                        <div className="h-px w-65 max-w-6xl bg-[#99A9BB]"></div>

                        {diaryMovie.length === 0 ? (
                            <p className="text-sm text-[#8898A9]">No recent activity yet.</p>
                        ) : (
                            <div className="text-sm text-slate-400 mt-5">
                                {diaryMovie.map((item) => (
                                    <div key={item.id} className="flex justify-between">
                                        <div>
                                            {(item.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                                        </div>
                                        <div>
                                            {item.media.title}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}


