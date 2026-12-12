"use client";

import Image from "next/image";
import { memo, useState } from "react";
import Link from "next/link";
import { TbClockCheck, TbClockPlus } from "react-icons/tb";
import { Film, Star, Tv } from "lucide-react";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

export interface AiRecommendationItem {
    id: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath: string | null;
    releaseDate: string | null;
    rating: number;
    overview?: string;
    reason: string;
}

interface RecommendationCardProps {
    item: AiRecommendationItem;
    inWatchlist: boolean;
    onWatchlistToggle?: (key: string, nextState: boolean) => void;
}

const RecommendationCard = memo(function RecommendationCard({
    item,
    inWatchlist,
    onWatchlistToggle,
}: RecommendationCardProps) {
    const [saved, setSaved] = useState(inWatchlist);
    const [busy, setBusy] = useState(false);

    const releaseYear = item.releaseDate ? item.releaseDate.slice(0, 4) : "—";
    const itemKey = `${item.mediaType}:${item.id}`;
    const posterSrc = getTmdbImageUrl(item.posterPath, "w342");

    const handleToggleWatchlist = async () => {
        if (busy) return;
        const prev = saved;
        setSaved(!prev);
        setBusy(true);

        try {
            const res = await fetch("/api/watchlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: String(item.id),
                    title: item.title,
                    poster_path: item.posterPath || "",
                    media_type: item.mediaType,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setSaved(prev);
                return;
            }
            const nextState = typeof data.inWatchlist === "boolean" ? data.inWatchlist : !data.removed;
            setSaved(nextState);
            onWatchlistToggle?.(itemKey, nextState);
        } catch {
            setSaved(prev);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="group flex flex-col rounded-lg border border-[#D4AF37]/20 bg-[#14171F]/90 overflow-hidden shadow-[0_6px_18px_rgba(0,0,0,0.45)] hover:border-[#D4AF37]/60 transition-all duration-200">
            {/* Poster Link */}
            <Link
                href={`/content/${item.mediaType}/${item.id}`}
                prefetch={false}
                className="relative block w-full aspect-[2/3] bg-[#1B1F2A] overflow-hidden"
            >
                {posterSrc ? (
                    <Image
                        src={posterSrc}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 15vw"
                        loading="lazy"
                        placeholder="blur"
                        blurDataURL={POSTER_BLUR_DATA_URL}
                        unoptimized={!isTmdbUrl(posterSrc)}
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-[11px] text-[#A19B8F]">
                        {item.title}
                    </div>
                )}

                {/* Media Type + Rating Badges */}
                <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0A0B0F]/85 backdrop-blur-sm border border-white/10 text-[9px] font-semibold uppercase tracking-wider text-[#F5F2EB]">
                        {item.mediaType === "movie" ? (
                            <Film className="w-2.5 h-2.5 text-[#D4AF37]" />
                        ) : (
                            <Tv className="w-2.5 h-2.5 text-[#D4AF37]" />
                        )}
                        {item.mediaType === "movie" ? "Movie" : "Series"}
                    </span>

                    {item.rating > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#0A0B0F]/85 backdrop-blur-sm border border-[#D4AF37]/35 text-[10px] font-semibold text-[#D4AF37]">
                            <Star className="w-2.5 h-2.5 fill-[#D4AF37] text-[#D4AF37]" />
                            {item.rating.toFixed(1)}
                        </span>
                    )}
                </div>
            </Link>

            {/* Details + AI Reason + Watchlist */}
            <div className="flex-1 flex flex-col justify-between p-2.5 gap-2">
                <div>
                    <div className="flex items-start justify-between gap-1.5">
                        <Link
                            href={`/content/${item.mediaType}/${item.id}`}
                            prefetch={false}
                            className="font-semibold text-xs sm:text-[13px] text-[#F5F2EB] hover:text-[#D4AF37] transition-colors line-clamp-2 leading-snug"
                        >
                            {item.title}
                        </Link>
                        <span className="text-[11px] text-[#A19B8F] shrink-0 pt-0.5">{releaseYear}</span>
                    </div>

                    <p className="mt-1.5 text-[11px] text-[#C7C1B5] leading-snug line-clamp-3">
                        {item.reason}
                    </p>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-1.5">
                    <Link
                        href={`/content/${item.mediaType}/${item.id}`}
                        prefetch={false}
                        className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37] hover:underline"
                    >
                        Details →
                    </Link>

                    <button
                        type="button"
                        onClick={handleToggleWatchlist}
                        disabled={busy}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                            saved
                                ? "bg-[#D4AF37] text-[#0A0B0F]"
                                : "bg-[#1B1F2A] hover:bg-[#252B3B] text-[#F5F2EB] border border-white/15"
                        }`}
                    >
                        {saved ? (
                            <>
                                <TbClockCheck className="text-xs" />
                                <span>Saved</span>
                            </>
                        ) : (
                            <>
                                <TbClockPlus className="text-xs text-[#D4AF37]" />
                                <span>Watchlist</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
});

export default RecommendationCard;
