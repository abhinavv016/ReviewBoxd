"use client";

import FetchMovieCard from "@/components/homePage/MovieCard";
import FetchTvCard from "@/components/homePage/TvCard";
import ViewMoreArrowCard from "@/components/homePage/ViewMoreArrowCard";
import { SimilarMediaItem } from "@/lib/fetchSimilar";

interface SimilarSectionProps {
    mediaType: "movie" | "tv";
    id: string;
    title: string;
    items: SimilarMediaItem[];
}

export default function SimilarSection({
    mediaType,
    id,
    title,
    items,
}: SimilarSectionProps) {
    if (!items || items.length === 0) return null;

    const visibleItems = items.slice(0, 10);
    const heading = mediaType === "movie" ? "SIMILAR MOVIES" : "SIMILAR TV SHOWS";
    const similarHref = `/content/${mediaType}/${id}/similar`;
    const ariaLabel = `View ${mediaType === "movie" ? "movies" : "TV shows"} similar to ${title}`;

    return (
        <section className="mt-12 sm:mt-16 w-full">
            <div className="flex items-center justify-between text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <h2>{heading}</h2>
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            <div className="w-full">
                <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                    {visibleItems.map((item) =>
                        mediaType === "movie" ? (
                            <FetchMovieCard key={item.id} movie={item} />
                        ) : (
                            <FetchTvCard key={item.id} tv={item} />
                        )
                    )}
                    <ViewMoreArrowCard
                        href={similarHref}
                        label={ariaLabel}
                        text="See All"
                    />
                </div>
            </div>
        </section>
    );
}
