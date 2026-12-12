import Image from "next/image";
import StaticStars from "@/components/activity/StaticStars";
import Activity from "@/components/profileDropdown/ActivityBar";
import { authOptions } from "@/lib/auth";
import fetchComp from "@/lib/fetchDetails";
import { prisma } from "@/lib/prisma";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FaHeart } from "react-icons/fa";

async function resolveMissingReleaseDate(mediaId: string, mediaType: string): Promise<string | null> {
    try {
        const res = await fetchComp({ media_type: mediaType, id: mediaId });
        const date = res.data?.details?.release_date || res.data?.details?.first_air_date || null;
        if (date) {
            await prisma.media
                .update({
                    where: { id: mediaId },
                    data: { releaseDate: date },
                })
                .catch(() => {});
        }
        return date;
    } catch {
        return null;
    }
}

export default async function Diary({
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

    const rawEntries = await prisma.reviews.findMany({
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
    });

    const missingDateIds = Array.from(
        new Set(
            rawEntries
                .filter((e) => !e.media.releaseDate)
                .map((e) => `${e.media.mediaType === "tv" ? "tv" : "movie"}:${e.media.id}`)
        )
    );

    const resolvedDateMap = new Map<string, string | null>();
    await Promise.all(
        missingDateIds.slice(0, 10).map(async (key) => {
            const [mType, mId] = key.split(":");
            if (mType && mId) {
                resolvedDateMap.set(mId, await resolveMissingReleaseDate(mId, mType));
            }
        })
    );

    const entries = rawEntries.map((entry) => {
        const mediaType = entry.media.mediaType === "tv" ? "tv" : "movie";
        const releaseDate =
            entry.media.releaseDate ?? resolvedDateMap.get(entry.media.id) ?? null;
        const releaseYear = releaseDate ? releaseDate.slice(0, 4) : null;
        const loggedDate = entry.watchedMovie?.watchedAt || entry.createdAt;

        return {
            id: entry.id,
            mediaId: entry.mediaId,
            mediaType,
            title: entry.media.title,
            posterPath: entry.media.posterPath,
            releaseYear,
            loggedDate,
            rating: entry.rating,
            liked: Boolean(entry.watchedMovie?.liked),
        };
    });

    entries.sort((a, b) => b.loggedDate.getTime() - a.loggedDate.getTime());

    return (
        <div className="w-full pb-16">
            <Activity />
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6">
                <div className="flex flex-col">
                    <div className="flex justify-between items-center text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        <span>DIARY</span>
                        <span>{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
                    </div>
                    <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>

                    {entries.length === 0 ? (
                        <p className="text-[#A19B8F] py-12 text-center text-sm sm:text-base">
                            No diary entries yet. Review a movie or series to log it here!
                        </p>
                    ) : (
                        <div className="mt-4 flex flex-col divide-y divide-white/10 bg-[#14171F]/90 border border-[#D4AF37]/15 rounded-lg overflow-hidden">
                            {entries.map((item) => {
                                const href = `/content/${item.mediaType}/${item.mediaId}`;
                                const posterSrc = getTmdbImageUrl(item.posterPath, "w185");
                                const month = item.loggedDate
                                    .toLocaleDateString("en-US", { month: "short" })
                                    .toUpperCase();
                                const day = item.loggedDate.getDate();
                                const year = item.loggedDate.getFullYear();

                                return (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-3 sm:gap-5 px-3.5 sm:px-5 py-3 hover:bg-[#1B1F2A]/70 transition-colors"
                                    >
                                        {/* Left: Date + Poster + Name & Release Year */}
                                        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                            {/* Logged Date */}
                                            <div className="w-12 sm:w-14 shrink-0 text-center rounded bg-[#0E1118] border border-white/10 py-1.5 px-1">
                                                <div className="text-[10px] font-semibold tracking-wider text-[#D4AF37] leading-none">
                                                    {month} {day}
                                                </div>
                                                <div className="text-[10px] text-[#A19B8F] mt-1 leading-none">
                                                    {year}
                                                </div>
                                            </div>

                                            {/* Poster */}
                                            <Link
                                                href={href}
                                                prefetch={false}
                                                className="relative w-11 sm:w-13 aspect-[2/3] shrink-0 rounded border border-white/15 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-colors"
                                            >
                                                {posterSrc ? (
                                                    <Image
                                                        src={posterSrc}
                                                        alt={item.title}
                                                        fill
                                                        sizes="56px"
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
                                            </Link>

                                            {/* Name & Release Year */}
                                            <div className="min-w-0 flex flex-col gap-1">
                                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                                    <Link
                                                        href={href}
                                                        prefetch={false}
                                                        className="text-sm sm:text-base font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors truncate"
                                                    >
                                                        {item.title}
                                                    </Link>
                                                    {item.releaseYear && (
                                                        <span className="text-xs sm:text-sm text-[#A19B8F] shrink-0">
                                                            {item.releaseYear}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="inline-flex items-center self-start rounded bg-[#0E1118] border border-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#A19B8F]">
                                                    {item.mediaType === "tv" ? "Series" : "Movie"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Right: Star Rating + Heart */}
                                        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                                            <div className="flex items-center gap-1.5">
                                                <StaticStars rating={item.rating} />
                                            </div>

                                            <div
                                                className="w-5 flex justify-center"
                                                title={item.liked ? "Loved" : "Not loved"}
                                            >
                                                <FaHeart
                                                    className={`w-4 h-4 ${
                                                        item.liked ? "text-[#E11D48]" : "text-[#7B776E]/30"
                                                    }`}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
