import Image from "next/image";
import Link from "next/link";
import { memo } from "react";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

export interface UpcomingMediaItem {
    id: number;
    title?: string;
    name?: string;
    poster_path: string | null;
    release_date: string | null;
    release_place: string;
    media_type: "movie" | "tv";
}

function formatReleaseDate(dateStr?: string | null): string {
    if (!dateStr) return "TBA";
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}

function getPlaceBadgeStyle(place: string): string {
    const lower = place.toLowerCase();
    if (lower.includes("theatre")) {
        return "bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/30";
    }
    if (lower.includes("netflix")) {
        return "bg-[#E11D48]/15 text-[#FB7185] border-[#E11D48]/30";
    }
    if (lower.includes("prime")) {
        return "bg-[#38BDF8]/15 text-[#7DD3FC] border-[#38BDF8]/30";
    }
    if (lower.includes("disney") || lower.includes("hotstar")) {
        return "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/30";
    }
    return "bg-[#1B1F2A] text-[#D7D2C8] border-white/15";
}

const UpcomingCard = memo(function UpcomingCard({ item }: { item: UpcomingMediaItem }) {
    const label = item.title || item.name || "Untitled";
    const formattedDate = formatReleaseDate(item.release_date);
    const badgeStyle = getPlaceBadgeStyle(item.release_place);
    const posterSrc = getTmdbImageUrl(item.poster_path, "w342");

    return (
        <Link href={`/content/${item.media_type}/${item.id}`} prefetch={false} className="shrink-0 w-[135px] sm:w-[155px] group">
            <div className="flex flex-col rounded-md border-2 border-white/10 group-hover:border-[#D4AF37] overflow-hidden bg-[#14171F]/95 cursor-pointer transition-all duration-200 hover:scale-[1.04]">
                <div className="relative w-full h-[195px] sm:h-[225px] bg-[#1B1F2A] overflow-hidden">
                    {posterSrc ? (
                        <Image
                            src={posterSrc}
                            alt={label}
                            fill
                            sizes="(max-width: 640px) 135px, 155px"
                            loading="lazy"
                            placeholder="blur"
                            blurDataURL={POSTER_BLUR_DATA_URL}
                            unoptimized={!isTmdbUrl(posterSrc)}
                            className="object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                            {label}
                        </div>
                    )}
                </div>

                <div className="p-2.5 flex flex-col gap-1.5 bg-[#14171F]">
                    <div className="text-xs sm:text-sm font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors line-clamp-1">
                        {label}
                    </div>
                    <div className="text-[11px] text-[#A19B8F]">
                        {formattedDate}
                    </div>
                    <span
                        className={`inline-flex items-center self-start rounded border px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold tracking-wide line-clamp-1 ${badgeStyle}`}
                    >
                        {item.release_place}
                    </span>
                </div>
            </div>
        </Link>
    );
});

export default UpcomingCard;
