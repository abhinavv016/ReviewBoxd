"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

export interface UserReviewEntry {
    id: number;
    mediaId: string;
    content: string;
    rating: number | null;
    likedCount: number;
    createdAt: string;
    updatedAt: string;
    liked: boolean;
    media: {
        id: string;
        title: string;
        posterPath: string | null;
        mediaType: string;
    };
}

type FilterTab = "all" | "movie" | "tv";

export default function UserReviewsList({ reviews }: { reviews: UserReviewEntry[] }) {
    const [activeTab, setActiveTab] = useState<FilterTab>("all");

    const filtered =
        activeTab === "all"
            ? reviews
            : reviews.filter((r) => (r.media.mediaType || "movie") === activeTab);

    return (
        <div>
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-5">
                <div className="inline-flex rounded-md border border-[#D4AF37]/25 p-1 bg-[#14171F]/90">
                    {(
                        [
                            { key: "all", label: "All" },
                            { key: "movie", label: "Movies" },
                            { key: "tv", label: "Series" },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-3.5 py-1.5 rounded text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                activeTab === tab.key
                                    ? "bg-[#D4AF37] text-[#0A0B0F]"
                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <span className="text-xs sm:text-sm text-[#A19B8F]">
                    {filtered.length} {filtered.length === 1 ? "review" : "reviews"}
                </span>
            </div>

            {filtered.length === 0 ? (
                <p className="text-[#A19B8F] py-12 text-center text-sm sm:text-base">
                    No {activeTab === "movie" ? "movie " : activeTab === "tv" ? "series " : ""}reviews yet.
                </p>
            ) : (
                <div className="flex flex-col gap-4">
                    {filtered.map((item) => {
                        const mediaType = item.media.mediaType === "tv" ? "tv" : "movie";
                        const href = `/content/${mediaType}/${item.mediaId}`;
                        const posterSrc = getTmdbImageUrl(item.media.posterPath, "w342");

                        return (
                            <div
                                key={item.id}
                                className="flex gap-4 p-4 bg-[#14171F]/90 rounded-lg border border-[#D4AF37]/15"
                            >
                                <Link
                                    href={href}
                                    prefetch={false}
                                    className="relative w-20 sm:w-24 aspect-[2/3] shrink-0 rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-colors"
                                >
                                    {posterSrc ? (
                                        <Image
                                            src={posterSrc}
                                            alt={item.media.title}
                                            fill
                                            sizes="(max-width: 640px) 80px, 96px"
                                            loading="lazy"
                                            placeholder="blur"
                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                            unoptimized={!isTmdbUrl(posterSrc)}
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                                            {item.media.title}
                                        </div>
                                    )}
                                </Link>

                                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Link
                                                href={href}
                                                prefetch={false}
                                                className="text-base sm:text-lg font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors"
                                            >
                                                {item.media.title}
                                            </Link>
                                            <span className="rounded bg-[#1B1F2A] border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#A19B8F]">
                                                {mediaType === "tv" ? "Series" : "Movie"}
                                            </span>
                                            {item.rating !== null && (
                                                <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-2 py-0.5 text-xs font-semibold text-[#D4AF37]">
                                                    ★ {item.rating} / 5
                                                </span>
                                            )}
                                            {item.liked && (
                                                <span className="text-xs font-medium text-[#E11D48]">
                                                    ♥ Loved
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-xs text-[#A19B8F] mt-1">
                                            Reviewed on{" "}
                                            {new Date(item.updatedAt).toLocaleDateString("en-US", {
                                                month: "short",
                                                day: "numeric",
                                                year: "numeric",
                                            })}
                                        </p>

                                        <p className="mt-2.5 text-sm text-[#D7D2C8] whitespace-pre-line leading-relaxed">
                                            {item.content}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
