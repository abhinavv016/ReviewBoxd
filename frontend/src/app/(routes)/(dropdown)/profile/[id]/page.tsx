import Image from "next/image";
import UserIcon from "@/icons/UserIcon";
import StaticStars from "@/components/activity/StaticStars";
import ProfileOptionsMenu from "@/components/profileDropdown/ProfileOptionsMenu";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import { Globe, Mail } from "lucide-react";
import { getServerSession } from "next-auth";
import Link from "next/link";
import Activity from "@/components/profileDropdown/ActivityBar";
import { redirect } from "next/navigation";
import { FaHeart, FaXTwitter } from "react-icons/fa6";

export default async function Profile({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const decodedUsername = decodeURIComponent(id);
    const session = await getServerSession(authOptions);

    const targetUser = await prisma.user.findUnique({
        where: { username: decodedUsername },
        select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
            xHandle: true,
            bio: true,
            website: true,
            profileImage: true,
            createdAt: true,
        },
    });

    const userId = targetUser?.id || session?.user?.id;
    if (!userId) {
        redirect("/");
    }

    const resolvedUser =
        targetUser ||
        (await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                firstName: true,
                lastName: true,
                xHandle: true,
                bio: true,
                website: true,
                profileImage: true,
                createdAt: true,
            },
        }));

    const username = resolvedUser?.username || session?.user?.username || decodedUsername;
    const fullName = [resolvedUser?.firstName, resolvedUser?.lastName].filter(Boolean).join(" ");
    const isOwnProfile = Boolean(session?.user?.id && session.user.id === userId);
    const startOfYear = new Date(new Date().getFullYear(), 0, 1);

    const [watchedRows, reviewRows, watchlistRows] = await Promise.all([
        prisma.watchedMovie.findMany({
            where: { userId },
            select: {
                id: true,
                mediaId: true,
                watchedAt: true,
                media: {
                    select: {
                        id: true,
                        title: true,
                        posterPath: true,
                        mediaType: true,
                    },
                },
            },
            orderBy: { watchedAt: "desc" },
        }),
        prisma.reviews.findMany({
            where: { userId, content: { not: "" } },
            select: {
                id: true,
                mediaId: true,
                content: true,
                rating: true,
                likedCount: true,
                createdAt: true,
                updatedAt: true,
                media: {
                    select: {
                        id: true,
                        title: true,
                        posterPath: true,
                        mediaType: true,
                        releaseDate: true,
                    },
                },
                watchedMovie: {
                    select: {
                        watchedAt: true,
                        liked: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        }),
        prisma.watchlist.findMany({
            where: { userId },
            select: {
                id: true,
                mediaId: true,
                mediaType: true,
                title: true,
                posterPath: true,
            },
        }),
    ]);

    const recentWatched = watchedRows.slice(0, 4);
    let watchedMoviesCount = 0;
    let watchedSeriesCount = 0;
    let watchedThisYearCount = 0;
    for (const row of watchedRows) {
        if (row.media.mediaType === "tv") watchedSeriesCount++;
        else watchedMoviesCount++;
        if (row.watchedAt >= startOfYear) watchedThisYearCount++;
    }

    const reviewsCount = reviewRows.length;
    const diaryMovie = reviewRows.slice(0, 10);
    const recentReviewed = [...reviewRows]
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 3);

    const allMoviesWatchlist = watchlistRows.filter((w) => w.mediaType === "movie");
    const allSeriesWatchlist = watchlistRows.filter((w) => w.mediaType === "tv");
    const moviesList = allMoviesWatchlist.slice(0, 5);
    const seriesList = allSeriesWatchlist.slice(0, 5);
    const moviesCount = allMoviesWatchlist.length;
    const seriesCount = allSeriesWatchlist.length;

    const stats = [
        { label: "MOVIES", value: watchedMoviesCount, href: `/movie/${username}` },
        { label: "SERIES", value: watchedSeriesCount, href: `/series/${username}` },
        { label: "THIS YEAR", value: watchedThisYearCount, href: `/movie/${username}` },
        { label: "REVIEWS", value: reviewsCount, href: `/reviews/${username}` },
        { label: "WATCHLIST", value: moviesCount + seriesCount, href: `/watchlist/${username}` },
    ];

    return (
        <div className="w-full text-[#F5F2EB] pb-16">
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6 sm:mt-10">
                {/* Profile Header (Avatar + Actions left, Stats right) */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 py-2">
                    <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-full bg-[#1B1F2A] flex items-center justify-center border-2 border-[#D4AF37]/40 shadow-lg overflow-hidden">
                            {resolvedUser?.profileImage ? (
                                <Image
                                    src={resolvedUser.profileImage}
                                    alt={fullName || username}
                                    fill
                                    sizes="96px"
                                    priority
                                    unoptimized
                                    className="object-cover"
                                />
                            ) : (
                                <UserIcon size={44} />
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="font-bold text-xl sm:text-2xl text-[#F5F2EB] tracking-tight">
                                    {fullName || username}
                                </h1>
                                {fullName && (
                                    <span className="text-xs sm:text-sm text-[#A19B8F]">
                                        @{username}
                                    </span>
                                )}
                                {isOwnProfile && (
                                    <Link
                                        href="/settings"
                                        className="bg-[#1B1F2A] hover:bg-[#D4AF37] hover:text-[#0A0B0F] border border-white/15 text-[11px] font-bold tracking-wider uppercase rounded px-3 py-1 transition-colors cursor-pointer"
                                    >
                                        EDIT PROFILE
                                    </Link>
                                )}
                                <ProfileOptionsMenu
                                    username={username}
                                    displayName={fullName || username}
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A19B8F]">
                                {resolvedUser?.xHandle && (
                                    <a
                                        href={`https://x.com/${resolvedUser.xHandle}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
                                    >
                                        <FaXTwitter className="w-3.5 h-3.5" />
                                        <span>@{resolvedUser.xHandle}</span>
                                    </a>
                                )}
                                {resolvedUser?.website && (
                                    <a
                                        href={resolvedUser.website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
                                    >
                                        <Globe className="w-3.5 h-3.5" />
                                        <span>{resolvedUser.website.replace(/^https?:\/\//i, "")}</span>
                                    </a>
                                )}
                                {resolvedUser?.email && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5" />
                                        <span>{resolvedUser.email}</span>
                                    </span>
                                )}
                                {!resolvedUser?.xHandle && !resolvedUser?.website && (
                                    <span>
                                        Reviewboxd Member
                                        {resolvedUser?.createdAt
                                            ? ` · Joined ${resolvedUser.createdAt.getFullYear()}`
                                            : ""}
                                    </span>
                                )}
                            </div>

                            {resolvedUser?.bio && (
                                <p className="text-xs sm:text-sm text-[#D7D2C8] max-w-xl leading-relaxed mt-0.5">
                                    {resolvedUser.bio}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Vertical-divided Stats */}
                    <div className="flex items-center divide-x divide-white/10 overflow-x-auto no-scrollbar">
                        {stats.map((stat) => (
                            <Link
                                key={stat.label}
                                href={stat.href}
                                className="group px-3.5 sm:px-5 first:pl-0 last:pr-0 text-center shrink-0"
                            >
                                <div className="text-lg sm:text-2xl font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors leading-none">
                                    {stat.value}
                                </div>
                                <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#A19B8F] mt-1.5">
                                    {stat.label}
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            {/* Sub-Navigation Bar below Profile Header */}
            <Activity variant="profile" profileUsername={username} />

            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6">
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
                                <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                                    {recentWatched.map((item, index) => {
                                        const mediaType = item.media.mediaType === "tv" ? "tv" : "movie";
                                        const posterSrc = getTmdbImageUrl(item.media.posterPath, "w342");
                                        return (
                                            <Link key={item.id} href={`/content/${mediaType}/${item.media.id}`} prefetch={false}>
                                                <div className="relative w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-transform hover:scale-105">
                                                    {posterSrc ? (
                                                        <Image
                                                            src={posterSrc}
                                                            alt={item.media.title}
                                                            fill
                                                            sizes="(max-width: 640px) 25vw, 180px"
                                                            priority={index < 4}
                                                            placeholder="blur"
                                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                                            unoptimized={!isTmdbUrl(posterSrc)}
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-[#A19B8F]">
                                                            {item.media.title}
                                                        </div>
                                                    )}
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
                                        const posterSrc = getTmdbImageUrl(item.media.posterPath, "w342");
                                        return (
                                            <div key={item.id} className="flex gap-4 p-3 bg-[#14171F]/80 rounded-lg border border-white/10">
                                                <Link
                                                    href={`/content/${mediaType}/${item.mediaId}`}
                                                    prefetch={false}
                                                    className="relative w-20 sm:w-28 aspect-[2/3] shrink-0 rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer"
                                                >
                                                    {posterSrc ? (
                                                        <Image
                                                            src={posterSrc}
                                                            alt={item.media.title}
                                                            fill
                                                            sizes="112px"
                                                            loading="lazy"
                                                            placeholder="blur"
                                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                                            unoptimized={!isTmdbUrl(posterSrc)}
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-[#A19B8F]">
                                                            {item.media.title}
                                                        </div>
                                                    )}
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
                                    {moviesList.map((item) => {
                                        const posterSrc = getTmdbImageUrl(item.posterPath, "w185");
                                        return (
                                            <Link key={item.id} href={`/content/movie/${item.mediaId}`} prefetch={false}>
                                                <div className="relative w-full aspect-[2/3] rounded-md border border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer">
                                                    {posterSrc ? (
                                                        <Image
                                                            src={posterSrc}
                                                            alt={item.title}
                                                            fill
                                                            sizes="90px"
                                                            loading="lazy"
                                                            placeholder="blur"
                                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                                            unoptimized={!isTmdbUrl(posterSrc)}
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center p-1 text-center text-[9px] text-[#A19B8F]">
                                                            {item.title}
                                                        </div>
                                                    )}
                                                </div>
                                            </Link>
                                        );
                                    })}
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
                                    {seriesList.map((item) => {
                                        const posterSrc = getTmdbImageUrl(item.posterPath, "w185");
                                        return (
                                            <Link key={item.id} href={`/content/tv/${item.mediaId}`} prefetch={false}>
                                                <div className="relative w-full aspect-[2/3] rounded-md border border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer">
                                                    {posterSrc ? (
                                                        <Image
                                                            src={posterSrc}
                                                            alt={item.title}
                                                            fill
                                                            sizes="90px"
                                                            loading="lazy"
                                                            placeholder="blur"
                                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                                            unoptimized={!isTmdbUrl(posterSrc)}
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center p-1 text-center text-[9px] text-[#A19B8F]">
                                                            {item.title}
                                                        </div>
                                                    )}
                                                </div>
                                            </Link>
                                        );
                                    })}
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
                                    {diaryMovie.map((item) => {
                                        const mediaType = item.media.mediaType === "tv" ? "tv" : "movie";
                                        const loggedDate = item.watchedMovie?.watchedAt || item.createdAt;
                                        const releaseYear = item.media.releaseDate?.slice(0, 4);
                                        return (
                                            <div key={item.id} className="flex items-center justify-between py-2.5 gap-3">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span className="text-[#A19B8F] text-xs shrink-0">
                                                        {loggedDate.toLocaleDateString("en-US", {
                                                            month: "short",
                                                            day: "numeric",
                                                        })}
                                                    </span>
                                                    <Link
                                                        href={`/content/${mediaType}/${item.mediaId}`}
                                                        className="font-medium text-[#F5F2EB] hover:text-[#D4AF37] transition-colors truncate"
                                                    >
                                                        {item.media.title}
                                                        {releaseYear ? (
                                                            <span className="text-[#A19B8F] font-normal ml-1.5">
                                                                {releaseYear}
                                                            </span>
                                                        ) : null}
                                                    </Link>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {item.rating !== null && (
                                                        <StaticStars rating={item.rating} sizeClass="w-3 h-3" />
                                                    )}
                                                    {item.watchedMovie?.liked && (
                                                        <FaHeart className="w-3 h-3 text-[#E11D48]" />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
