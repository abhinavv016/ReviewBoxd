"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Film, Search, Tv } from "lucide-react";
import type { FranchiseCardData } from "@/lib/franchiseData";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

const CATEGORIES = [
    "All",
    "Superhero",
    "Sci-Fi & Fantasy",
    "Action",
    "Horror & Thriller",
    "Drama & Crime",
    "Animation",
] as const;

type CategoryFilter = (typeof CATEGORIES)[number];

export default function FranchisesGridClient({
    franchises,
    isLoggedIn,
}: {
    franchises: FranchiseCardData[];
    isLoggedIn: boolean;
}) {
    const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All");
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return franchises.filter((f) => {
            if (activeCategory !== "All" && f.category !== activeCategory) return false;
            if (!q) return true;
            return (
                f.name.toLowerCase().includes(q) ||
                f.shortName.toLowerCase().includes(q) ||
                f.tagline.toLowerCase().includes(q)
            );
        });
    }, [franchises, activeCategory, query]);

    const totalTitles = useMemo(
        () => franchises.reduce((sum, f) => sum + f.totalCount, 0),
        [franchises]
    );
    const totalWatched = useMemo(
        () => franchises.reduce((sum, f) => sum + f.watchedCount, 0),
        [franchises]
    );

    return (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-8 sm:pt-12 pb-16 text-[#F5F2EB]">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                <div>
                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                        Cinematic Universes
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1">
                        Franchise Progress Tracker
                    </h1>
                    <p className="text-sm text-[#A19B8F] mt-1.5 max-w-xl">
                        Explore {franchises.length} iconic movie &amp; TV universes in release order or chronological watch order, and track every title you&apos;ve completed.
                    </p>
                </div>

                {isLoggedIn && (
                    <div className="rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/25 px-4 py-3 flex items-center gap-3 shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                        <div className="flex flex-col">
                            <span className="text-[11px] uppercase tracking-wider text-[#A19B8F]">
                                Overall Completed
                            </span>
                            <span className="text-sm font-bold text-[#F5F2EB]">
                                {totalWatched} / {totalTitles} titles
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Search & Category Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="relative flex-1 max-w-sm">
                    <Search
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7B776E]"
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search franchises..."
                        className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#14171F]/90 border border-[#D4AF37]/20 focus:outline-none focus:ring-1 focus:ring-[#D4AF37] text-sm text-[#F5F2EB] placeholder-[#7B776E]"
                    />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {CATEGORIES.map((cat) => {
                        const active = activeCategory === cat;
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setActiveCategory(cat)}
                                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                    active
                                        ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37] font-semibold"
                                        : "bg-[#14171F]/80 text-[#A19B8F] border-[#D4AF37]/20 hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]"
                                }`}
                            >
                                {cat}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Grid */}
            {filtered.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#7B776E]">
                    No franchises matched &ldquo;{query}&rdquo;.
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {filtered.map((f) => {
                        const imgSrc = f.coverBackdrop || f.coverPoster;
                        const isComplete = f.totalCount > 0 && f.watchedCount >= f.totalCount;

                        return (
                            <Link
                                key={f.slug}
                                href={`/franchises/${f.slug}`}
                                prefetch={false}
                                className="group rounded-xl overflow-hidden bg-[#14171F]/90 border border-[#D4AF37]/20 hover:border-[#D4AF37]/65 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.55),0_0_18px_rgba(212,175,55,0.12)] flex flex-col"
                            >
                                {/* Cover Backdrop */}
                                <div className="relative w-full aspect-[16/9] bg-[#1B1F2A] overflow-hidden">
                                    {imgSrc ? (
                                        <Image
                                            src={imgSrc}
                                            alt={f.name}
                                            fill
                                            unoptimized
                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            placeholder="blur"
                                            blurDataURL={POSTER_BLUR_DATA_URL}
                                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Film className="w-10 h-10 text-[#D4AF37]/35" />
                                        </div>
                                    )}

                                    <div className="absolute inset-0 bg-gradient-to-t from-[#14171F] via-[#0A0B0F]/45 to-transparent" />

                                    <span
                                        className="absolute top-2.5 left-2.5 rounded-md bg-[#0A0B0F]/85 border border-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F2EB]/90"
                                    >
                                        {f.category}
                                    </span>

                                    {isLoggedIn && isComplete && (
                                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-[#0A0B0F]">
                                            <CheckCircle2 size={11} />
                                            Completed
                                        </span>
                                    )}

                                    <div className="absolute inset-x-0 bottom-0 p-4">
                                        <h2 className="text-lg font-extrabold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors leading-tight">
                                            {f.name}
                                        </h2>
                                    </div>
                                </div>

                                {/* Body */}
                                <div className="p-4 pt-2 flex flex-col gap-3 flex-1 justify-between">
                                    <p className="text-xs text-[#A19B8F] line-clamp-2 leading-relaxed">
                                        {f.tagline}
                                    </p>

                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center justify-between text-[11px] text-[#A19B8F]">
                                            <span className="inline-flex items-center gap-2">
                                                {f.movieCount > 0 && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Film size={11} className="text-[#D4AF37]" />
                                                        {f.movieCount} {f.movieCount === 1 ? "Film" : "Films"}
                                                    </span>
                                                )}
                                                {f.tvCount > 0 && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Tv size={11} className="text-[#D4AF37]" />
                                                        {f.tvCount} {f.tvCount === 1 ? "Series" : "Series"}
                                                    </span>
                                                )}
                                            </span>

                                            {isLoggedIn && (
                                                <span
                                                    className={`font-semibold ${
                                                        isComplete ? "text-[#34D399]" : "text-[#D4AF37]"
                                                    }`}
                                                >
                                                    {f.watchedCount}/{f.totalCount} ({f.progressPct}%)
                                                </span>
                                            )}
                                        </div>

                                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-300 ${
                                                    isComplete
                                                        ? "bg-[#10B981]"
                                                        : "bg-gradient-to-r from-[#B8922A] to-[#D4AF37]"
                                                }`}
                                                style={{ width: `${isLoggedIn ? f.progressPct : 0}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
