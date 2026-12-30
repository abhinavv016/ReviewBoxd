import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import Cast from "@/components/contentPage/castComp";
import Crew from "@/components/contentPage/crewComp";
import Details from "@/components/contentPage/detailsComp";
import fetchComp from "@/lib/fetchDetails";
import { getReviewsForMedia } from "@/lib/fetchReviews";
import { fetchSimilarMedia } from "@/lib/fetchSimilar";
import Tabs from "@/components/contentPage/tabsComp";
import ContentDetailsCard from "@/components/contentPage/ContentDetailsCard";
import ReviewsSection from "@/components/contentPage/ReviewsSection";
import SimilarSection from "@/components/contentPage/SimilarSection";
import EpisodesSection, { type SeasonSummary } from "@/components/contentPage/EpisodesSection";
import WhereToWatchBox, { type WatchAvailability } from "@/components/contentPage/WhereToWatchBox";
import ContentTitleLogo from "@/components/contentPage/ContentTitleLogo";
import ContentActionPanel from "@/components/activity/ContentActionPanel";
import { getTmdbImageUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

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
    const { media_type, id } = await params;

    if (media_type !== "movie" && media_type !== "tv") {
        notFound();
    }

    const [result, cast, crewDetails, details, similarItems, formattedReviews] = await Promise.all([
        fetchComp({ media_type, id }),
        Cast({ params: { media_type, id } }),
        Crew({ params: { media_type, id } }),
        Details({ params: { media_type, id } }),
        fetchSimilarMedia(media_type, id, 10, 3600),
        getReviewsForMedia(String(id)),
    ]);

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
    const trailerKey: string | null = result.data.trailerKey || null;
    const logoPath: string | null = result.data.logoPath || null;
    const watchAvailability: WatchAvailability | null =
        result.data.watchAvailability || null;
    const trailerUrl = trailerKey
        ? `https://www.youtube.com/watch?v=${trailerKey}`
        : `https://www.youtube.com/results?search_query=${encodeURIComponent(
              `${title}${releaseYear ? ` ${releaseYear}` : ""} official trailer`
          )}`;
    const networks: { id?: number; name: string; logo_path?: string | null }[] = Array.isArray(content.networks)
        ? content.networks.filter((n: { name?: string }) => Boolean(n?.name))
        : [];
    const seasons: SeasonSummary[] =
        media_type === "tv" && Array.isArray(content.seasons)
            ? content.seasons
                  .filter(
                      (s: { season_number?: number; episode_count?: number }) =>
                          typeof s?.season_number === "number" && (s?.episode_count ?? 0) > 0
                  )
                  .map((s: { season_number: number; name?: string; episode_count: number; air_date?: string | null }) => ({
                      season_number: s.season_number,
                      name: s.name || `Season ${s.season_number}`,
                      episode_count: s.episode_count,
                      air_date: s.air_date || null,
                  }))
            : [];
    const creators: { id?: number; name: string }[] = Array.isArray(content.created_by)
        ? content.created_by.filter((c: { name?: string }) => Boolean(c?.name))
        : [];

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

    const nextEp =
        media_type === "tv" && content.next_episode_to_air
            ? (content.next_episode_to_air as {
                  season_number?: number;
                  episode_number?: number;
                  air_date?: string | null;
                  name?: string | null;
              })
            : null;
    const nextEpisodeLabel = (() => {
        if (!nextEp || !nextEp.air_date) return null;
        const formattedAir = formatDate(nextEp.air_date);
        const code =
            typeof nextEp.season_number === "number" &&
            typeof nextEp.episode_number === "number"
                ? `S${String(nextEp.season_number).padStart(2, "0")}E${String(nextEp.episode_number).padStart(2, "0")}`
                : null;
        if (code && formattedAir) return `Next: ${code} · ${formattedAir}`;
        if (code) return `Next: ${code}`;
        return formattedAir ? `Next Episode: ${formattedAir}` : null;
    })();

    const infoItems: { label: string; value: string; subValue?: string | null }[] = [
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
        ...(content.status
            ? [{ label: "Status", value: content.status, subValue: nextEpisodeLabel }]
            : []),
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
            {/* Letterboxd-style Full-Bleed Backdrop Banner */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[440px] sm:h-[540px] md:h-[640px] overflow-hidden bg-[#0A0B0F]">
                <div className="relative w-full max-w-[1440px] h-full mx-auto">
                    {content.backdrop_path && (
                        <Image
                            src={getTmdbImageUrl(content.backdrop_path, "w1280") || ""}
                            alt=""
                            fill
                            priority
                            sizes="100vw"
                            className="object-cover object-top"
                        />
                    )}

                    {/* Left & right soft edge vignette into obsidian */}
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                "linear-gradient(to right, #0A0B0F 0%, rgba(10,11,15,0.75) 8%, rgba(10,11,15,0.22) 20%, rgba(10,11,15,0) 34%, rgba(10,11,15,0) 66%, rgba(10,11,15,0.22) 80%, rgba(10,11,15,0.75) 92%, #0A0B0F 100%)",
                        }}
                    />

                    {/* Subtle top scrim so floating navbar links stay crisp */}
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                "linear-gradient(to bottom, rgba(10,11,15,0.68) 0%, rgba(10,11,15,0.18) 20%, rgba(10,11,15,0) 38%)",
                        }}
                    />

                    {/* Smooth bottom fade into page canvas */}
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                "linear-gradient(to top, #0A0B0F 0%, rgba(10,11,15,0.92) 12%, rgba(10,11,15,0.48) 28%, rgba(10,11,15,0) 54%)",
                        }}
                    />
                </div>
            </div>

            {/* Content Container — pushed lower so backdrop & subjects shine above the title */}
            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-[280px] sm:pt-[360px] md:pt-[440px]">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    
                    {/* Left: Poster & Trailer */}
                    <div className="flex flex-col items-center sm:items-start w-36 sm:w-48 lg:w-60 shrink-0 mx-auto sm:mx-0 gap-3">
                        <div className="relative w-full aspect-[2/3] rounded-lg border-2 border-[#D4AF37]/30 overflow-hidden shadow-2xl bg-[#1B1F2A]">
                            {content.poster_path ? (
                                <Image
                                    src={getTmdbImageUrl(content.poster_path, "w500") || ""}
                                    alt={title}
                                    fill
                                    priority
                                    sizes="(max-width: 640px) 144px, (max-width: 1024px) 192px, 240px"
                                    placeholder="blur"
                                    blurDataURL={POSTER_BLUR_DATA_URL}
                                    className="object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-[#A19B8F]">
                                    {title}
                                </div>
                            )}
                        </div>

                        <div className="hidden sm:flex flex-col gap-3 w-full">
                            <a
                                href={trailerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#14171F]/90 hover:bg-[#D4AF37] text-[#F5F2EB] hover:text-[#0A0B0F] px-3.5 py-2.5 text-xs sm:text-sm font-semibold tracking-wide transition-colors shadow-lg cursor-pointer"
                            >
                                <Play size={14} className="fill-current" />
                                <span>Watch Trailer</span>
                            </a>

                            <WhereToWatchBox
                                mediaType={media_type}
                                watchAvailability={watchAvailability}
                                networks={networks}
                                status={content.status || null}
                                releaseDate={content.release_date || content.first_air_date || null}
                            />
                        </div>
                    </div>

                    {/* Middle: Details & Tabs */}
                    <div className="flex-1 min-w-0 w-full">
                        <div className="flex flex-col">
                            <ContentTitleLogo title={title} logoPath={logoPath} />

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base text-[#A19B8F] mt-2">
                                {releaseYear && <span className="font-semibold text-[#D4AF37]">{releaseYear}</span>}
                                {directors.length > 0 && (
                                    <span>
                                        Directed by{" "}
                                        {directors.map((director, idx) => (
                                            <span key={`${director.id ?? director.name}-${idx}`}>
                                                {idx > 0 && ", "}
                                                {director.id ? (
                                                    <Link
                                                        href={`/person/director/${director.id}`}
                                                        prefetch={false}
                                                        className="font-bold text-[#F5F2EB] hover:text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-4 transition-colors"
                                                    >
                                                        {director.name}
                                                    </Link>
                                                ) : (
                                                    <strong className="text-[#F5F2EB]">{director.name}</strong>
                                                )}
                                            </span>
                                        ))}
                                    </span>
                                )}
                                {creators.length > 0 && (
                                    <span>
                                        Created by{" "}
                                        {creators.map((creator, idx) => (
                                            <span key={`${creator.id ?? creator.name}-${idx}`}>
                                                {idx > 0 && ", "}
                                                {creator.id ? (
                                                    <Link
                                                        href={`/person/crew/${creator.id}`}
                                                        prefetch={false}
                                                        className="font-bold text-[#F5F2EB] hover:text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-4 transition-colors"
                                                    >
                                                        {creator.name}
                                                    </Link>
                                                ) : (
                                                    <strong className="text-[#F5F2EB]">{creator.name}</strong>
                                                )}
                                            </span>
                                        ))}
                                    </span>
                                )}
                                {networks.length > 0 && (
                                    <span>
                                        Network:{" "}
                                        {networks.map((network, idx) => (
                                            <span key={`${network.id ?? network.name}-${idx}`}>
                                                {idx > 0 && ", "}
                                                {network.id ? (
                                                    <Link
                                                        href={`/network/${network.id}`}
                                                        prefetch={false}
                                                        className="font-bold text-[#F5F2EB] hover:text-[#D4AF37] underline decoration-[#D4AF37]/40 underline-offset-4 transition-colors"
                                                    >
                                                        {network.name}
                                                    </Link>
                                                ) : (
                                                    <strong className="text-[#F5F2EB]">{network.name}</strong>
                                                )}
                                            </span>
                                        ))}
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

                        {/* Mobile Action Card & Details: Displayed right here on screens < lg */}
                        <div className="lg:hidden mt-6 w-full max-w-sm mx-auto sm:mx-0 flex flex-col gap-4">
                            <ContentActionPanel media={mediaPayload} />
                            <ContentDetailsCard
                                details={{
                                    studio: studio ?? [],
                                    country: country ?? [],
                                    spoken_language: spoken_language ?? [],
                                    genres: genres ?? [],
                                }}
                            />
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
                                            {item.subValue && (
                                                <div className="text-xs font-semibold text-[#D4AF37] mt-1">
                                                    {item.subValue}
                                                </div>
                                            )}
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

                    </div>

                    {/* Right: Desktop Action Card & Details (hidden on mobile, visible on lg+) */}
                    <div className="hidden lg:flex lg:flex-col gap-4 w-64 shrink-0">
                        <ContentActionPanel media={mediaPayload} />
                        <ContentDetailsCard
                            details={{
                                studio: studio ?? [],
                                country: country ?? [],
                                spoken_language: spoken_language ?? [],
                                genres: genres ?? [],
                            }}
                        />
                    </div>

                </div>

                {/* Episodes & Episode Reviews (Web Series / TV only) */}
                {media_type === "tv" && seasons.length > 0 && (
                    <EpisodesSection tvId={String(id)} seasons={seasons} />
                )}

                {/* Cast & Crew Tabs */}
                <div className="w-full mt-8">
                    <Tabs
                        mediaType={media_type}
                        contentId={id}
                        cast={cast ?? []}
                        crew={topCrew ?? []}
                    />
                </div>

                {/* Reviews Section */}
                <ReviewsSection
                    mediaId={String(id)}
                    mediaType={media_type}
                    reviews={formattedReviews}
                />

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