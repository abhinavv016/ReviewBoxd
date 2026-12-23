"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { Clapperboard, Film, Tv, User as UserIcon } from "lucide-react";
import { Content } from "@/lib/fetchContent";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

type SearchFilter = "all" | "titles" | "people";

interface SearchResultProps {
    decodedQuery: string;
    contents: Content[];
}

function getPersonRoleLabel(item: Content): string {
    if (item.role === "director") return "Director";
    if (item.role === "actor") return "Actor";
    if (item.known_for_department) return item.known_for_department;
    return "Crew";
}

function getPersonHref(item: Content): string {
    const role =
        item.role === "director" || item.role === "actor" || item.role === "crew"
            ? item.role
            : item.known_for_department === "Directing"
              ? "director"
              : item.known_for_department === "Acting"
                ? "actor"
                : "crew";
    return `/person/${role}/${item.id}`;
}

export default function SearchResult({ decodedQuery, contents }: SearchResultProps) {
    const [activeFilter, setActiveFilter] = useState<SearchFilter>("all");

    const allSorted = useMemo(
        () =>
            [...contents]
                .filter((c) =>
                    c.media_type === "person"
                        ? Boolean(c.title)
                        : Boolean(c.poster_path) && (c.media_type === "movie" || c.media_type === "tv")
                )
                .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0)),
        [contents]
    );

    const titlesCount = useMemo(
        () => allSorted.filter((c) => c.media_type !== "person").length,
        [allSorted]
    );
    const peopleCount = useMemo(
        () => allSorted.filter((c) => c.media_type === "person").length,
        [allSorted]
    );

    const visibleResults = useMemo(() => {
        if (activeFilter === "titles") {
            return allSorted.filter((c) => c.media_type !== "person");
        }
        if (activeFilter === "people") {
            return allSorted.filter((c) => c.media_type === "person");
        }
        return allSorted;
    }, [allSorted, activeFilter]);

    if (allSorted.length === 0) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-16 text-center text-[#A19B8F]">
                <p className="text-lg">No results found for &ldquo;{decodedQuery}&rdquo;.</p>
                <p className="text-sm mt-2 text-[#7B776E]">
                    Try searching for a movie, TV series, actor, or director.
                </p>
            </div>
        );
    }

    const filterTabs: { id: SearchFilter; label: string; count: number }[] = [
        { id: "all", label: "All", count: allSorted.length },
        { id: "titles", label: "Movies & Series", count: titlesCount },
        { id: "people", label: "Actors & Directors", count: peopleCount },
    ];

    return (
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pb-16">
            {/* Header */}
            <div className="flex flex-col items-center mt-8 sm:mt-12 mb-5">
                <h2 className="text-[#A19B8F] text-center text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    SHOWING MATCHES FOR &ldquo;<span className="text-[#D4AF37]">{decodedQuery.toUpperCase()}</span>&rdquo;
                </h2>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-3"></div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
                {filterTabs.map((tab) => {
                    const isActive = activeFilter === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveFilter(tab.id)}
                            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors border cursor-pointer ${
                                isActive
                                    ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37]"
                                    : "bg-[#14171F]/80 text-[#A19B8F] border-[#D4AF37]/20 hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]"
                            }`}
                        >
                            {tab.label}
                            <span
                                className={`ml-1.5 text-[11px] ${
                                    isActive ? "text-[#0A0B0F]/75" : "text-[#7B776E]"
                                }`}
                            >
                                {tab.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {visibleResults.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#7B776E]">
                    No {activeFilter === "people" ? "actors or directors" : "movies or series"} matched &ldquo;{decodedQuery}&rdquo;.
                </div>
            ) : (
                <ul className="space-y-6 w-full">
                    <AnimatePresence mode="popLayout">
                        {visibleResults.map((content, index) => {
                            const isPerson = content.media_type === "person";

                            if (isPerson) {
                                const profileSrc = getTmdbImageUrl(content.profile_path ?? null, "w185");
                                const roleLabel = getPersonRoleLabel(content);
                                const isDirector = content.role === "director";
                                const knownForList = Array.isArray(content.known_for)
                                    ? content.known_for.filter(Boolean)
                                    : [];
                                const creditCount =
                                    typeof content.credit_count === "number" && content.credit_count > 0
                                        ? content.credit_count
                                        : null;

                                return (
                                    <motion.li
                                        key={`person-${content.id}`}
                                        layout
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -16 }}
                                        transition={{
                                            delay: Math.min(index * 0.03, 0.35),
                                            duration: 0.25,
                                            ease: "easeOut",
                                        }}
                                        className="flex flex-col gap-4 text-[#F5F2EB]"
                                    >
                                        <Link
                                            href={getPersonHref(content)}
                                            prefetch={false}
                                            className="flex gap-4 sm:gap-5 cursor-pointer group"
                                        >
                                            {/* Portrait */}
                                            <div className="relative w-20 sm:w-28 aspect-[2/3] shrink-0 rounded-md border-2 border-[#D4AF37]/30 group-hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-colors flex items-center justify-center">
                                                {profileSrc ? (
                                                    <Image
                                                        src={profileSrc}
                                                        alt={content.title}
                                                        fill
                                                        sizes="(max-width: 640px) 80px, 112px"
                                                        priority={index < 4}
                                                        loading={index < 4 ? undefined : "lazy"}
                                                        placeholder="blur"
                                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                                        unoptimized
                                                        className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <UserIcon className="w-8 h-8 sm:w-10 sm:h-10 text-[#D4AF37]/60" />
                                                )}
                                            </div>

                                            {/* Person Info */}
                                            <div className="flex flex-col justify-start min-w-0 pt-0.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-base sm:text-xl font-bold group-hover:text-[#D4AF37] transition-colors leading-snug">
                                                        {content.title}
                                                    </h3>
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium uppercase tracking-wide bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/35">
                                                        {isDirector ? (
                                                            <Clapperboard className="w-3 h-3" />
                                                        ) : (
                                                            <UserIcon className="w-3 h-3" />
                                                        )}
                                                        {roleLabel}
                                                    </span>
                                                    {creditCount !== null && (
                                                        <span className="text-xs text-[#7B776E]">
                                                            {creditCount} {creditCount === 1 ? "title" : "titles"}
                                                        </span>
                                                    )}
                                                </div>
                                                {knownForList.length > 0 && (
                                                    <p className="mt-1.5 text-[#A19B8F] text-xs sm:text-sm line-clamp-2 leading-relaxed">
                                                        <span className="text-[#7B776E]">Known for: </span>
                                                        {knownForList.join(", ")}
                                                    </p>
                                                )}
                                            </div>
                                        </Link>

                                        <div className="h-px w-full bg-[#D4AF37]/15"></div>
                                    </motion.li>
                                );
                            }

                            const releaseYear = content.release_date?.slice(0, 4);
                            const isTv = content.media_type === "tv";
                            const posterSrc = getTmdbImageUrl(content.poster_path, "w342");

                            return (
                                <motion.li
                                    key={`${content.media_type}-${content.id}`}
                                    layout
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -16 }}
                                    transition={{
                                        delay: Math.min(index * 0.03, 0.35),
                                        duration: 0.25,
                                        ease: "easeOut",
                                    }}
                                    className="flex flex-col gap-4 text-[#F5F2EB]"
                                >
                                    <Link
                                        href={`/content/${content.media_type}/${content.id}`}
                                        prefetch={false}
                                        className="flex gap-4 sm:gap-5 cursor-pointer group"
                                    >
                                        {/* Poster */}
                                        <div className="relative w-20 sm:w-28 aspect-[2/3] shrink-0 rounded-md border-2 border-white/10 group-hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-colors">
                                            {posterSrc ? (
                                                <Image
                                                    src={posterSrc}
                                                    alt={content.title}
                                                    fill
                                                    sizes="(max-width: 640px) 80px, 112px"
                                                    priority={index < 4}
                                                    loading={index < 4 ? undefined : "lazy"}
                                                    placeholder="blur"
                                                    blurDataURL={POSTER_BLUR_DATA_URL}
                                                    unoptimized={!isTmdbUrl(posterSrc)}
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-[#A19B8F]">
                                                    {content.title}
                                                </div>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex flex-col justify-start min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-base sm:text-xl font-bold group-hover:text-[#D4AF37] transition-colors leading-snug">
                                                    {content.title}{" "}
                                                    {releaseYear ? (
                                                        <span className="text-[#A19B8F] font-normal">({releaseYear})</span>
                                                    ) : null}
                                                </h3>
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium uppercase tracking-wide bg-white/5 text-[#A19B8F] border border-white/15">
                                                    {isTv ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />}
                                                    {isTv ? "TV Series" : "Movie"}
                                                </span>
                                            </div>
                                            {content.overview && (
                                                <p className="mt-1.5 text-[#A19B8F] text-xs sm:text-sm line-clamp-3 sm:line-clamp-4 leading-relaxed">
                                                    {content.overview}
                                                </p>
                                            )}
                                        </div>
                                    </Link>

                                    <div className="h-px w-full bg-[#D4AF37]/15"></div>
                                </motion.li>
                            );
                        })}
                    </AnimatePresence>
                </ul>
            )}
        </div>
    );
}
