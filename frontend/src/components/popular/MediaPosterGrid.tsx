import Image from "next/image";
import Link from "next/link";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

export interface PosterGridItem {
    id: number;
    title?: string;
    name?: string;
    poster_path: string | null;
}

interface MediaPosterGridProps {
    heading: string;
    mediaType: "movie" | "tv";
    items: PosterGridItem[];
    backHref?: string;
    backLabel?: string;
    showRank?: boolean;
    emptyMessage?: string;
}

export default function MediaPosterGrid({
    heading,
    mediaType,
    items,
    backHref = "/",
    backLabel = "← Back to Home",
    showRank = false,
    emptyMessage = "No titles found.",
}: MediaPosterGridProps) {
    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pb-12">
            <div className="flex flex-col mt-8 sm:mt-12 font-medium">
                <div className="flex flex-wrap justify-between items-center gap-2">
                    <h1 className="text-[#F5F2EB] text-lg sm:text-2xl font-bold tracking-wider uppercase">
                        {heading}
                    </h1>
                    <Link
                        href={backHref}
                        className="text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors"
                    >
                        {backLabel}
                    </Link>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2"></div>
            </div>

            {items.length === 0 ? (
                <p className="text-sm sm:text-base text-[#A19B8F] py-16 text-center">
                    {emptyMessage}
                </p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4 mt-6">
                    {items.map((item, index) => {
                        const label = item.title || item.name || "Untitled";
                        const posterSrc = getTmdbImageUrl(item.poster_path, "w342");
                        return (
                            <Link key={item.id} href={`/content/${mediaType}/${item.id}`} prefetch={false}>
                                <div className="relative w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-all hover:scale-105">
                                    {showRank && (
                                        <span className="absolute top-1.5 left-1.5 z-10 rounded bg-[#0A0B0F]/85 border border-[#D4AF37]/40 px-1.5 py-0.5 text-[10px] sm:text-xs font-semibold text-[#D4AF37]">
                                            #{index + 1}
                                        </span>
                                    )}
                                    {posterSrc ? (
                                        <Image
                                            src={posterSrc}
                                            alt={label}
                                            fill
                                            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 20vw, 14vw"
                                            priority={index < 7}
                                            loading={index < 7 ? undefined : "lazy"}
                                            placeholder="blur"
                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                            unoptimized={!isTmdbUrl(posterSrc)}
                                            className="object-cover rounded-sm"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                            {label}
                                        </div>
                                    )}
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
