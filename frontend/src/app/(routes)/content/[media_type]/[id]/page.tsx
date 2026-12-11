import Cast from "@/components/contentPage/castComp";
import Crew from "@/components/contentPage/crewComp";
import Details from "@/components/contentPage/detailsComp";
import fetchComp from "@/lib/fetchDetails";
import { fetchSimilarMedia } from "@/lib/fetchSimilar";
import Tabs from "@/components/contentPage/tabsComp";
import ReviewsSection, { ContentReviewItem } from "@/components/contentPage/ReviewsSection";
import SimilarSection from "@/components/contentPage/SimilarSection";
import WatchedMovie from "@/components/activity/watchMovie";
import WatchedSeries from "@/components/activity/watchSeries";
import { getServerSession } from "next-auth";
import NotUser from "@/components/activity/notSigninUser";
import { authOptions } from "@/lib/auth";
import { getUserMediaStatus } from "@/lib/userMediaStatus";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

function formatRuntime(minutes?: number | null): string | null {
    if (!minutes || minutes <= 0) return null;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

function formatDate(dateStr?: string | null): string | null {
    if (!dateStr) return null;
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function formatCurrency(amount?: number | null): string | null {
    if (!amount || amount <= 0) return null;
    if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000) return `$${Math.round(amount / 1_000)}K`;
    return `$${amount}`;
}

function formatVoteCount(count?: number | null): string | null {
    if (!count || count <= 0) return null;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
    return String(count);
}

export default async function ContentPage({
    params,
}: {
    params: Promise<{ media_type: string; id: string }>;
}) {
    const session = await getServerSession(authOptions);
    const { media_type, id } = await params;

    if (media_type !== "movie" && media_type !== "tv") {
        notFound();
    }

    const [result, cast, crewDetails, details, similarItems, userStatus, rawMediaReviews] = await Promise.all([
        fetchComp({ media_type, id }),
        Cast({ params: { media_type, id } }),
        Crew({ params: { media_type, id } }),
        Details({ params: { media_type, id } }),
        fetchSimilarMedia(media_type, id, 10),
        getUserMediaStatus(session?.user?.id, id),
        prisma.reviews.findMany({
            where: {
                mediaId: String(id),
                content: { not: "" },
            },
            include: {
                user: { select: { id: true, username: true } },
                watchedMovie: { select: { liked: true } },
            },
            orderBy: { updatedAt: "desc" },
        }),
    ]);

    const currentUserId = session?.user?.id;
    const formattedReviews: ContentReviewItem[] = rawMediaReviews
        .map((r) => ({
            id: r.id,
            content: r.content,
            rating: r.rating,
            updatedAt: r.updatedAt,
            liked: Boolean(r.watchedMovie?.liked),
            isCurrentUser: Boolean(currentUserId && r.user.id === currentUserId),
            username: r.user.username,
        }))
        .sort((a, b) => Number(b.isCurrentUser) - Number(a.isCurrentUser));

    const directors = crewDetails.directors;
    const topCrew = crewDetails.topCrew;

    const studio = details.studio;
    const country = details.country;
    const spoken_language = details.spoken_language;
    const genres = details.genres;

    const content = result.data.details || {};
    const title = content.title || content.name || "Unknown Title";
    const originalTitle = content.original_title || content.original_name;
    const releaseYear = (content.release_date || content.first_air_date)?.slice(0, 4);
    const networks = (content.networks || [])
        .map((n: { name: string }) => n.name)
        .filter(Boolean)
        .join(", ") || null;
    const creators = (content.created_by || [])
        .map((c: { name: string }) => c.name)
        .filter(Boolean)
        .join(", ") || null;

    const rating = typeof content.vote_average === "number" && content.vote_average > 0
        ? content.vote_average.toFixed(1)
        : null;
    const voteCount = formatVoteCount(content.vote_count);
    const runtime = formatRuntime(content.runtime);
    const episodeRuntime = formatRuntime(content.episode_run_time?.[0]);
    const formattedReleaseDate = formatDate(content.release_date);
    const formattedFirstAir = formatDate(content.first_air_date);
    const formattedLastAir = formatDate(content.last_air_date);
    const budget = formatCurrency(content.budget);
    const revenue = formatCurrency(content.revenue);

    const mediaPayload = {
        id: String(content.id ?? id),
        title,
        poster_path: content.poster_path,
        media_type,
        release_date: content.release_date || content.first_air_date || "",
    };

    const infoItems: { label: string; value: string }[] = [
        ...(media_type === "movie" && formattedReleaseDate
            ? [{ label: "Release Date", value: formattedReleaseDate }]
            : []),
        ...(media_type === "tv" && formattedFirstAir
            ? [{
                label: "Air Dates",
                value: formattedLastAir ? `${formattedFirstAir} – ${formattedLastAir}` : `${formattedFirstAir} – Present`,
            }]
            : []),
        ...(originalTitle && originalTitle !== title
            ? [{ label: "Original Title", value: originalTitle }]
            : []),
        ...(content.status ? [{ label: "Status", value: content.status }] : []),
        ...(media_type === "movie" && budget ? [{ label: "Budget", value: budget }] : []),
        ...(media_type === "movie" && revenue ? [{ label: "Box Office", value: revenue }] : []),
        ...(media_type === "tv" && content.number_of_seasons
            ? [{
                label: "Seasons & Episodes",
                value: `${content.number_of_seasons} Season${content.number_of_seasons === 1 ? "" : "s"} · ${content.number_of_episodes ?? 0} Episodes`,
            }]
            : []),
        ...(media_type === "tv" && content.type
            ? [{ label: "Series Type", value: content.type }]
            : []),
        ...(media_type === "tv" && episodeRuntime
            ? [{ label: "Episode Runtime", value: episodeRuntime }]
            : []),
    ];

    return (
        <div className="relative w-full min-h-screen bg-[#0A0B0F] text-[#F5F2EB] overflow-x-clip pb-16">
            {/* Backdrop Banner */}
            <div className="absolute inset-0 z-0 h-[380px] sm:h-[460px] md:h-[550px] overflow-hidden">
                {content.backdrop_path && (
                    <>
                        <div
                            className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-35 scale-110"
                            style={{
                                backgroundImage: `url(https://image.tmdb.org/t/p/w300${content.backdrop_path})`,
                            }}
                        />
                        <img
                            src={`https://image.tmdb.org/t/p/w1280${content.backdrop_path}`}
                            alt=""
                            decoding="async"
                            className="w-full h-full object-cover object-center opacity-40"
                        />
                    </>
                )}
                {/* Gradient Masks */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-[#0A0B0F]/65 to-[#0A0B0F]/35" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0F]/85 via-transparent to-[#0A0B0F]/85" />
            </div>

            {/* Content Container */}
            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 md:pt-36">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    
                    {/* Left: Poster */}
                    <div className="w-36 sm:w-48 lg:w-60 shrink-0 aspect-[2/3] rounded-lg border-2 border-[#D4AF37]/30 overflow-hidden shadow-2xl bg-[#1B1F2A] mx-auto sm:mx-0">
                        {content.poster_path ? (
                            <img
                                src={`https://image.tmdb.org/t/p/w500${content.poster_path}`}
                                alt={title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-[#A19B8F]">
                                {title}
                            </div>
                        )}
                    </div>

                    {/* Middle: Details & Tabs */}
                    <div className="flex-1 min-w-0 w-full">
                        <div className="flex flex-col">
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F5F2EB] leading-tight">
                                {title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base text-[#A19B8F] mt-2">
                                {releaseYear && <span className="font-semibold text-[#D4AF37]">{releaseYear}</span>}
                                {directors && (
                                    <span>
                                        Directed by <strong className="text-[#F5F2EB]">{directors}</strong>
                                    </span>
                                )}
                                {creators && (
                                    <span>
                                        Created by <strong className="text-[#F5F2EB]">{creators}</strong>
                                    </span>
                                )}
                                {networks && (
                                    <span>
                                        Network: <strong className="text-[#F5F2EB]">{networks}</strong>
                                    </span>
                                )}
                            </div>

                            {/* Quick Metadata Badges */}
                            <div className="flex flex-wrap items-center gap-2 mt-3">
                                {rating && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-[#14171F]/90 border border-[#D4AF37]/35 px-2.5 py-1 text-xs sm:text-sm font-semibold text-[#D4AF37]">
                                        ★ {rating} <span className="text-[#A19B8F] font-normal">/ 10{voteCount ? ` (${voteCount})` : ""}</span>
                                    </span>
                                )}
                                {runtime && (
                                    <span className="rounded-md bg-[#14171F]/90 border border-white/10 px-2.5 py-1 text-xs sm:text-sm text-[#F5F2EB]">
                                        {runtime}
                                    </span>
                                )}
                                {media_type === "tv" && content.number_of_seasons ? (
                                    <span className="rounded-md bg-[#14171F]/90 border border-white/10 px-2.5 py-1 text-xs sm:text-sm text-[#F5F2EB]">
                                        {content.number_of_seasons} Season{content.number_of_seasons === 1 ? "" : "s"} · {content.number_of_episodes ?? 0} Episodes
                                    </span>
                                ) : null}
                                {content.status && (
                                    <span className="rounded-md bg-[#14171F]/90 border border-white/10 px-2.5 py-1 text-xs sm:text-sm text-[#A19B8F]">
                                        {content.status}
                                    </span>
                                )}
                                {content.original_language && (
                                    <span className="rounded-md bg-[#14171F]/90 border border-white/10 px-2 py-1 text-xs font-semibold uppercase text-[#A19B8F]">
                                        {content.original_language}
                                    </span>
                                )}
                            </div>

                            {/* Genres */}
                            {genres.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-3">
                                    {genres.map((genre: string) => (
                                        <span
                                            key={genre}
                                            className="rounded-full bg-[#1B1F2A]/90 border border-[#D4AF37]/20 px-3 py-0.5 text-xs text-[#D7D2C8]"
                                        >
                                            {genre}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {content.tagline && (
                                <p className="mt-4 text-sm sm:text-base italic text-[#D4AF37]/85">
                                    &ldquo;{content.tagline}&rdquo;
                                </p>
                            )}

                            {content.overview && (
                                <p className="mt-3 text-sm sm:text-base text-[#D7D2C8] leading-relaxed">
                                    {content.overview}
                                </p>
                            )}
                        </div>

                        {/* Mobile Action Card: Displayed right here on screens < lg */}
                        <div className="lg:hidden mt-6 w-full max-w-sm mx-auto sm:mx-0">
                            {!session ? (
                                <NotUser />
                            ) : media_type === "movie" ? (
                                <WatchedMovie media={mediaPayload} initialStatus={userStatus} />
                            ) : (
                                <WatchedSeries media={mediaPayload} initialStatus={userStatus} />
                            )}
                        </div>

                        {/* More Information Grid */}
                        {(infoItems.length > 0 || content.homepage || content.imdb_id) && (
                            <div className="mt-7">
                                <h2 className="text-[#A19B8F] text-xs font-semibold tracking-wider uppercase mb-2">
                                    MORE INFORMATION
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {infoItems.map((item) => (
                                        <div
                                            key={item.label}
                                            className="rounded-md bg-[#14171F]/90 border border-[#D4AF37]/15 px-3.5 py-2.5"
                                        >
                                            <div className="text-[11px] uppercase tracking-wider text-[#A19B8F]">
                                                {item.label}
                                            </div>
                                            <div className="text-sm font-medium text-[#F5F2EB] mt-0.5">
                                                {item.value}
                                            </div>
                                        </div>
                                    ))}

                                    {(content.imdb_id || content.homepage) && (
                                        <div className="rounded-md bg-[#14171F]/90 border border-[#D4AF37]/15 px-3.5 py-2.5 flex flex-col justify-center">
                                            <div className="text-[11px] uppercase tracking-wider text-[#A19B8F]">
                                                External Links
                                            </div>
                                            <div className="flex flex-wrap gap-3 mt-1 text-xs sm:text-sm font-semibold">
                                                {content.imdb_id && (
                                                    <a
                                                        href={`https://www.imdb.com/title/${content.imdb_id}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-[#D4AF37] hover:text-[#E5C158] hover:underline"
                                                    >
                                                        IMDb ↗
                                                    </a>
                                                )}
                                                {content.homepage && (
                                                    <a
                                                        href={content.homepage}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-[#D4AF37] hover:text-[#E5C158] hover:underline"
                                                    >
                                                        Official Site ↗
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Cast, Crew, Details Tabs */}
                        <div className="w-full mt-6">
                            <Tabs
                                cast={cast ?? []}
                                crew={topCrew ?? []}
                                details={{
                                    studio: studio ?? [],
                                    country: country ?? [],
                                    spoken_language: spoken_language ?? [],
                                    genres: genres ?? [],
                                }}
                            />
                        </div>
                    </div>

                    {/* Right: Desktop Action Card (hidden on mobile, visible on lg+) */}
                    <div className="hidden lg:block w-64 shrink-0">
                        {!session ? (
                            <NotUser />
                        ) : media_type === "movie" ? (
                            <WatchedMovie media={mediaPayload} initialStatus={userStatus} />
                        ) : (
                            <WatchedSeries media={mediaPayload} initialStatus={userStatus} />
                        )}
                    </div>

                </div>

                {/* Reviews Section */}
                <ReviewsSection reviews={formattedReviews} />

                {/* Similar Movies / TV Shows (10 in single scrollable line + arrow card) */}
                <SimilarSection
                    mediaType={media_type}
                    id={id}
                    title={title}
                    items={similarItems}
                />
            </div>
        </div>
    );
}