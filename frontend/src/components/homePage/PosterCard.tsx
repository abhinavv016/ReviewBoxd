import Image from "next/image";
import Link from "next/link";
import { memo } from "react";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

interface PosterCardProps {
    id: number | string;
    title?: string;
    posterPath: string | null;
    mediaType: "movie" | "tv";
    priority?: boolean;
}

const PosterCard = memo(function PosterCard({
    id,
    title,
    posterPath,
    mediaType,
    priority = false,
}: PosterCardProps) {
    if (!title) return null;
    const posterSrc = getTmdbImageUrl(posterPath, "w342");

    return (
        <Link href={`/content/${mediaType}/${id}`} prefetch={false} className="shrink-0">
            <div className="relative w-[130px] h-[195px] sm:w-[150px] sm:h-[230px] shrink-0 rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-all duration-200 hover:scale-105">
                {posterSrc ? (
                    <Image
                        src={posterSrc}
                        alt={title}
                        fill
                        sizes="(max-width: 640px) 130px, 150px"
                        priority={priority}
                        loading={priority ? undefined : "lazy"}
                        placeholder="blur"
                        blurDataURL={POSTER_BLUR_DATA_URL}
                        unoptimized={!isTmdbUrl(posterSrc)}
                        className="object-cover rounded-md"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                        {title}
                    </div>
                )}
            </div>
        </Link>
    );
});

export default PosterCard;
