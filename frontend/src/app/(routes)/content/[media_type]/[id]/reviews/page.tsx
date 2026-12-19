import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ReviewsSection from "@/components/contentPage/ReviewsSection";
import fetchComp from "@/lib/fetchDetails";
import { getReviewsForMedia } from "@/lib/fetchReviews";
import { getTmdbImageUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
    return [];
}

export default async function ContentReviewsPage({
    params,
}: {
    params: Promise<{ media_type: string; id: string }>;
}) {
    const { media_type, id } = await params;

    if (media_type !== "movie" && media_type !== "tv") {
        notFound();
    }

    const [detailsRes, reviews] = await Promise.all([
        fetchComp({ media_type, id }),
        getReviewsForMedia(String(id)),
    ]);

    const content = detailsRes.data?.details || {};
    const title = content.title || content.name || "Unknown Title";
    const releaseYear = (content.release_date || content.first_air_date)?.slice(0, 4);
    const posterSrc = getTmdbImageUrl(content.poster_path, "w342");
    const backdropSrc = getTmdbImageUrl(content.backdrop_path, "w1280");
    const rating =
        typeof content.vote_average === "number" && content.vote_average > 0
            ? content.vote_average.toFixed(1)
            : null;

    return (
        <div className="relative w-full min-h-screen bg-[#0A0B0F] text-[#F5F2EB] overflow-x-clip pb-16">
            {/* Subtle Backdrop Banner */}
            {backdropSrc && (
                <div className="absolute inset-0 z-0 h-[300px] sm:h-[360px] overflow-hidden pointer-events-none">
                    <Image
                        src={backdropSrc}
                        alt=""
                        fill
                        priority
                        sizes="100vw"
                        className="object-cover object-center opacity-25"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-[#0A0B0F]/75 to-[#0A0B0F]/45" />
                </div>
            )}

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
                <Link
                    href={`/content/${media_type}/${id}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors mb-6"
                >
                    <ArrowLeft size={15} />
                    <span>Back to {title}</span>
                </Link>

                {/* Movie / Series Poster, Name & Description */}
                <div className="rounded-xl bg-[#14171F]/85 backdrop-blur-sm border border-[#D4AF37]/20 p-5 sm:p-6 flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                    <Link
                        href={`/content/${media_type}/${id}`}
                        prefetch={false}
                        className="relative w-28 sm:w-36 shrink-0 aspect-[2/3] rounded-lg border border-[#D4AF37]/30 overflow-hidden bg-[#1B1F2A] shadow-xl mx-auto sm:mx-0"
                    >
                        {posterSrc ? (
                            <Image
                                src={posterSrc}
                                alt={title}
                                fill
                                priority
                                sizes="(max-width: 640px) 112px, 144px"
                                placeholder="blur"
                                blurDataURL={POSTER_BLUR_DATA_URL}
                                className="object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                {title}
                            </div>
                        )}
                    </Link>

                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            {releaseYear && (
                                <span className="text-xs sm:text-sm font-semibold text-[#D4AF37]">
                                    {releaseYear}
                                </span>
                            )}
                            {rating && (
                                <span className="rounded bg-[#0E1118] border border-[#D4AF37]/30 px-2 py-0.5 text-xs font-semibold text-[#D4AF37]">
                                    ★ {rating} / 10
                                </span>
                            )}
                            <span className="rounded bg-[#0E1118] border border-white/10 px-2 py-0.5 text-[11px] uppercase tracking-wider text-[#A19B8F]">
                                {media_type === "movie" ? "Movie" : "TV Series"}
                            </span>
                        </div>

                        <Link
                            href={`/content/${media_type}/${id}`}
                            prefetch={false}
                            className="inline-block mt-1.5"
                        >
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F2EB] hover:text-[#D4AF37] transition-colors">
                                {title}
                            </h1>
                        </Link>

                        {content.tagline && (
                            <p className="mt-2 text-xs sm:text-sm italic text-[#D4AF37]/85">
                                &ldquo;{content.tagline}&rdquo;
                            </p>
                        )}

                        {content.overview && (
                            <p className="mt-2.5 text-xs sm:text-sm text-[#D7D2C8] leading-relaxed">
                                {content.overview}
                            </p>
                        )}
                    </div>
                </div>

                {/* All Reviews Only */}
                <ReviewsSection
                    mediaId={String(id)}
                    mediaType={media_type}
                    reviews={reviews}
                    showAll
                />
            </div>
        </div>
    );
}
