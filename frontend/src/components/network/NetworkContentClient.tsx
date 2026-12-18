"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Tv } from "lucide-react";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import type { NetworkInfo, NetworkShowItem } from "@/lib/fetchNetwork";

type SortBy = "popular" | "newest" | "rating";

interface NetworkContentClientProps {
    network: NetworkInfo;
    shows: NetworkShowItem[];
}

export default function NetworkContentClient({
    network,
    shows,
}: NetworkContentClientProps) {
    const [sortBy, setSortBy] = useState<SortBy>("popular");

    const sortedShows = useMemo(() => {
        return [...shows].sort((a, b) => {
            if (sortBy === "newest") {
                return String(b.release_date || "").localeCompare(String(a.release_date || ""));
            }
            if (sortBy === "rating") {
                if (b.vote_average !== a.vote_average) return b.vote_average - a.vote_average;
                return b.popularity - a.popularity;
            }
            if (b.popularity !== a.popularity) return b.popularity - a.popularity;
            return String(b.release_date || "").localeCompare(String(a.release_date || ""));
        });
    }, [shows, sortBy]);

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pt-6 sm:pt-10 pb-16 text-[#F5F2EB]">
            {/* Top Navigation Bar */}
            <div className="flex items-center justify-between gap-3 mb-6">
                <Link
                    href="/"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors"
                >
                    <ArrowLeft size={15} />
                    <span>Back to Home</span>
                </Link>
            </div>

            {/* Network Header Card */}
            <div className="rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 p-5 sm:p-7 flex flex-col sm:flex-row gap-5 sm:gap-7 items-center sm:items-start">
                <div className="relative w-32 h-20 sm:w-40 sm:h-24 shrink-0 rounded-lg border border-[#D4AF37]/30 bg-[#F5F2EB]/95 p-3 flex items-center justify-center overflow-hidden">
                    {network.logo_path ? (
                        <Image
                            src={network.logo_path}
                            alt={network.name}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 128px, 160px"
                            className="object-contain p-2.5"
                        />
                    ) : (
                        <Tv size={32} className="text-[#0A0B0F]" />
                    )}
                </div>

                <div className="flex-1 min-w-0 text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                            <Tv size={12} />
                            Network
                        </span>
                        <span className="text-xs text-[#A19B8F]">
                            {shows.length} {shows.length === 1 ? "Series" : "Series"}
                        </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-[#F5F2EB] mt-2">
                        {network.name}
                    </h1>

                    {(network.headquarters || network.origin_country) && (
                        <p className="text-xs sm:text-sm text-[#A19B8F] mt-1.5">
                            {[network.headquarters, network.origin_country].filter(Boolean).join(" · ")}
                        </p>
                    )}

                    {network.homepage && (
                        <a
                            href={network.homepage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#D4AF37] hover:text-[#E5C158] hover:underline mt-2.5"
                        >
                            <span>Official Website</span>
                            <ExternalLink size={13} />
                        </a>
                    )}
                </div>
            </div>

            {/* Section Heading + Sort */}
            <div className="mt-8 sm:mt-10">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h2 className="text-[#F5F2EB] text-base sm:text-xl font-bold tracking-wider uppercase">
                        Series on {network.name}
                    </h2>

                    <select
                        aria-label="Sort series"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortBy)}
                        className="w-fit rounded-md bg-[#14171F] border border-white/10 px-2.5 py-1.5 text-xs text-[#F5F2EB] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] cursor-pointer"
                    >
                        <option value="popular">Most Popular</option>
                        <option value="newest">Newest First</option>
                        <option value="rating">Highest Rated</option>
                    </select>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2.5" />
            </div>

            {/* Poster Grid */}
            {sortedShows.length === 0 ? (
                <p className="text-sm sm:text-base text-[#A19B8F] py-16 text-center">
                    No series found for {network.name}.
                </p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-3 sm:gap-4 mt-6">
                    {sortedShows.map((item, index) => {
                        const year = item.release_date?.slice(0, 4);
                        return (
                            <Link
                                key={item.id}
                                href={`/content/tv/${item.id}`}
                                prefetch={false}
                                className="group flex flex-col"
                            >
                                <div className="relative w-full aspect-[2/3] rounded-md border-2 border-white/10 group-hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-all group-hover:scale-105">
                                    {item.poster_path ? (
                                        <Image
                                            src={item.poster_path}
                                            alt={item.title}
                                            fill
                                            unoptimized
                                            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 20vw, 12vw"
                                            priority={index < 8}
                                            loading={index < 8 ? undefined : "lazy"}
                                            placeholder="blur"
                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                            className="object-cover rounded-sm"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                            {item.title}
                                        </div>
                                    )}
                                    {item.vote_average > 0 && (
                                        <span className="absolute top-1.5 right-1.5 rounded bg-[#0A0B0F]/85 border border-[#D4AF37]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                                            ★ {item.vote_average.toFixed(1)}
                                        </span>
                                    )}
                                </div>
                                <div className="mt-1.5 px-0.5">
                                    <p className="text-xs font-medium text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors line-clamp-1">
                                        {item.title}
                                    </p>
                                    <p className="text-[11px] text-[#A19B8F] line-clamp-1">
                                        {year || "TBA"}
                                    </p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
