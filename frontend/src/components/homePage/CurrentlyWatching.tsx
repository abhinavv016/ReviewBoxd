"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Check, Clock, Tv } from "lucide-react";
import type { CurrentlyWatchingItem } from "@/lib/currentlyWatching";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

function padTwo(n: number): string {
    return String(n).padStart(2, "0");
}

function getTodayIso(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

function formatReleaseDate(dateStr: string): string {
    const parsed = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}

function formatCountdown(dateStr: string, todayIso: string): string {
    const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
    const targetMs = new Date(`${dateStr}T00:00:00Z`).getTime();
    const diffDays = Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000));
    if (diffDays <= 0) return "Airs Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays < 30) return `In ${diffDays} days`;
    return "Upcoming";
}

export default function CurrentlyWatching({
    initialItems,
}: {
    initialItems: CurrentlyWatchingItem[];
}) {
    const [items, setItems] = useState<CurrentlyWatchingItem[]>(initialItems);
    const [busyKey, setBusyKey] = useState<string | null>(null);

    useEffect(() => {
        setItems(initialItems);
    }, [initialItems]);

    // If user isn't watching any in-progress series, render nothing
    if (!items || items.length === 0) return null;

    const todayIso = getTodayIso();

    const handleMarkNextWatched = async (
        e: React.MouseEvent,
        item: CurrentlyWatchingItem
    ) => {
        e.preventDefault();
        e.stopPropagation();
        if (busyKey) return;

        const key = `${item.tvId}:${item.seasonNumber}:${item.episodeNumber}`;
        setBusyKey(key);
        try {
            const res = await fetch("/api/episode-watch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "toggleEpisode",
                    tvId: item.tvId,
                    seasonNumber: item.seasonNumber,
                    episodeNumber: item.episodeNumber,
                }),
            });
            if (!res.ok) return;

            const refreshRes = await fetch("/api/currently-watching", {
                cache: "no-store",
            });
            if (refreshRes.ok) {
                const data = await refreshRes.json();
                if (Array.isArray(data?.items)) {
                    setItems(data.items);
                }
            }
        } catch {
            // Keep existing items on transient failure
        } finally {
            setBusyKey(null);
        }
    };

    return (
        <section className="mt-8 sm:mt-12 w-full">
            <div className="flex items-center justify-between text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <h2>CURRENTLY WATCHING</h2>
                <span className="text-xs font-normal normal-case tracking-normal text-[#7B776E]">
                    Up next &amp; upcoming
                </span>
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                {items.map((item) => {
                    const epCode = `S${padTwo(item.seasonNumber)}E${padTwo(item.episodeNumber)}`;
                    const imgSrc = item.episodeStill || item.seriesPoster;
                    const progressPct =
                        item.totalEpisodes > 0
                            ? Math.min(
                                  100,
                                  Math.round((item.watchedCount / item.totalEpisodes) * 100)
                              )
                            : 0;
                    const itemKey = `${item.tvId}:${item.seasonNumber}:${item.episodeNumber}`;
                    const isBusy = busyKey === itemKey;

                    // Dynamically treat episode as released as soon as its airDate arrives
                    const isUpcoming =
                        item.status === "upcoming" &&
                        Boolean(item.airDate && item.airDate > todayIso);

                    return (
                        <Link
                            key={item.tvId}
                            href={`/content/tv/${item.tvId}`}
                            prefetch={false}
                            className="group w-[260px] sm:w-[300px] shrink-0 rounded-xl overflow-hidden bg-[#14171F]/90 border border-[#D4AF37]/20 hover:border-[#D4AF37]/65 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,0,0,0.55),0_0_16px_rgba(212,175,55,0.12)] flex flex-col"
                        >
                            {/* Episode Still / Poster Thumbnail */}
                            <div className="relative w-full aspect-video bg-[#1B1F2A] overflow-hidden flex items-center justify-center">
                                {imgSrc ? (
                                    <Image
                                        src={imgSrc}
                                        alt={`${item.seriesName} ${epCode} - ${item.episodeName}`}
                                        fill
                                        unoptimized
                                        sizes="(max-width: 640px) 260px, 300px"
                                        placeholder="blur"
                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <Tv className="w-10 h-10 text-[#D4AF37]/40" />
                                )}

                                {/* Subtle vignette for badge legibility */}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0B0F]/80 via-transparent to-[#0A0B0F]/35" />

                                <span className="absolute top-2.5 left-2.5 rounded-md bg-[#0A0B0F]/85 border border-[#D4AF37]/45 px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#D4AF37] shadow">
                                    {epCode}
                                </span>

                                {isUpcoming && item.airDate ? (
                                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#D4AF37]/90 px-2 py-0.5 text-[10px] font-bold text-[#0A0B0F] shadow">
                                        <Clock size={10} />
                                        {formatCountdown(item.airDate, todayIso)}
                                    </span>
                                ) : (
                                    <span className="absolute top-2.5 right-2.5 rounded-md bg-[#0A0B0F]/80 border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5F2EB]/90">
                                        Up Next
                                    </span>
                                )}

                                {/* Progress bar along bottom edge of thumbnail */}
                                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                                    <div
                                        className={`h-full transition-all duration-300 ${
                                            isUpcoming
                                                ? "bg-gradient-to-r from-[#B8922A] to-[#D4AF37]"
                                                : "bg-gradient-to-r from-[#10B981] to-[#34D399]"
                                        }`}
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                            </div>

                            {/* Card Info */}
                            <div className="p-3.5 flex flex-col gap-2 flex-1 justify-between">
                                <div className="min-w-0">
                                    <h3 className="text-sm sm:text-base font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors truncate">
                                        {item.episodeName}
                                    </h3>
                                    <p className="text-xs text-[#A19B8F] truncate mt-0.5">
                                        {item.seriesName}
                                    </p>
                                </div>

                                {isUpcoming && item.airDate ? (
                                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px]">
                                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#D4AF37]">
                                            <Calendar size={12} />
                                            <span>{formatReleaseDate(item.airDate)}</span>
                                        </span>
                                        <span className="text-[#7B776E]">
                                            {item.watchedCount} / {item.totalEpisodes} watched
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                                        <span className="text-[11px] font-medium text-[#34D399]">
                                            {item.watchedCount} / {item.totalEpisodes} watched
                                        </span>

                                        <button
                                            type="button"
                                            disabled={Boolean(busyKey)}
                                            onClick={(e) => void handleMarkNextWatched(e, item)}
                                            className="inline-flex items-center gap-1 rounded-md bg-[#10B981]/15 hover:bg-[#10B981] border border-[#10B981]/40 px-2.5 py-1 text-[11px] font-semibold text-[#34D399] hover:text-[#0A0B0F] transition-colors cursor-pointer disabled:opacity-60"
                                        >
                                            <Check size={12} strokeWidth={2.5} />
                                            <span>
                                                {isBusy ? "..." : `Mark E${item.episodeNumber}`}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
