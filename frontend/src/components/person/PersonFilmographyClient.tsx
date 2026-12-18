"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Clapperboard, Film, User as UserIcon } from "lucide-react";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import type {
    PersonCreditItem,
    PersonProfile,
    PersonRole,
} from "@/lib/fetchPerson";

type MediaFilter = "all" | "movie" | "tv";
type SortBy = "popular" | "newest" | "rating";

interface PersonFilmographyClientProps {
    person: PersonProfile;
    role: PersonRole;
    credits: PersonCreditItem[];
}

function formatDate(dateStr?: string | null): string | null {
    if (!dateStr) return null;
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export default function PersonFilmographyClient({
    person,
    role,
    credits,
}: PersonFilmographyClientProps) {
    const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
    const [sortBy, setSortBy] = useState<SortBy>("popular");
    const [bioExpanded, setBioExpanded] = useState(false);

    const movieCount = useMemo(
        () => credits.filter((c) => c.media_type === "movie").length,
        [credits]
    );
    const tvCount = useMemo(
        () => credits.filter((c) => c.media_type === "tv").length,
        [credits]
    );

    const filteredCredits = useMemo(() => {
        const subset =
            mediaFilter === "all"
                ? credits
                : credits.filter((item) => item.media_type === mediaFilter);

        return [...subset].sort((a, b) => {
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
    }, [credits, mediaFilter, sortBy]);

    const roleHeading =
        role === "director"
            ? `Films Directed by ${person.name}`
            : role === "crew"
                ? `Crew Credits — ${person.name}`
                : `Filmography — ${person.name}`;

    const roleBadge =
        role === "director" ? "Director" : role === "crew" ? "Crew" : "Actor";

    const birthday = formatDate(person.birthday);
    const deathday = formatDate(person.deathday);
    const hasLongBio = (person.biography || "").length > 320;
    const displayBio =
        hasLongBio && !bioExpanded
            ? `${person.biography.slice(0, 320).trimEnd()}…`
            : person.biography;

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pt-6 sm:pt-10 pb-16 text-[#F5F2EB]">
            {/* Top Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <Link
                    href="/"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors"
                >
                    <ArrowLeft size={15} />
                    <span>Back to Home</span>
                </Link>

                <div className="flex items-center gap-2 text-xs">
                    <Link
                        href={`/person/director/${person.id}`}
                        prefetch={false}
                        className={`px-3 py-1 rounded-full border transition-colors ${
                            role === "director"
                                ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37] font-semibold"
                                : "bg-[#14171F] text-[#A19B8F] border-white/10 hover:border-[#D4AF37]/50 hover:text-[#F5F2EB]"
                        }`}
                    >
                        Directed
                    </Link>
                    <Link
                        href={`/person/actor/${person.id}`}
                        prefetch={false}
                        className={`px-3 py-1 rounded-full border transition-colors ${
                            role === "actor"
                                ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37] font-semibold"
                                : "bg-[#14171F] text-[#A19B8F] border-white/10 hover:border-[#D4AF37]/50 hover:text-[#F5F2EB]"
                        }`}
                    >
                        Acted In
                    </Link>
                </div>
            </div>

            {/* Person Hero Header */}
            <div className="rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 p-5 sm:p-7 flex flex-col sm:flex-row gap-5 sm:gap-7 items-start">
                <div className="relative w-28 sm:w-36 aspect-[2/3] shrink-0 rounded-lg overflow-hidden border border-[#D4AF37]/30 bg-[#1B1F2A] mx-auto sm:mx-0">
                    {person.profile_path ? (
                        <Image
                            src={person.profile_path}
                            alt={person.name}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 112px, 144px"
                            placeholder="blur"
                            blurDataURL={POSTER_BLUR_DATA_URL}
                            className="object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#A19B8F]">
                            <UserIcon size={36} />
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                            {role === "director" ? <Clapperboard size={12} /> : <Film size={12} />}
                            {roleBadge}
                        </span>
                        <span className="text-xs text-[#A19B8F]">
                            {credits.length} {credits.length === 1 ? "Title" : "Titles"}
                        </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-[#F5F2EB] mt-2">
                        {person.name}
                    </h1>

                    {(birthday || person.place_of_birth) && (
                        <p className="text-xs sm:text-sm text-[#A19B8F] mt-1.5">
                            {birthday ? `Born ${birthday}` : ""}
                            {deathday ? ` — Died ${deathday}` : ""}
                            {birthday && person.place_of_birth ? " · " : ""}
                            {person.place_of_birth || ""}
                        </p>
                    )}

                    {displayBio && (
                        <p className="text-xs sm:text-sm text-[#D7D2C8] leading-relaxed mt-3">
                            {displayBio}{" "}
                            {hasLongBio && (
                                <button
                                    type="button"
                                    onClick={() => setBioExpanded((prev) => !prev)}
                                    className="text-[#D4AF37] hover:underline font-medium cursor-pointer"
                                >
                                    {bioExpanded ? "Show less" : "Read more"}
                                </button>
                            )}
                        </p>
                    )}
                </div>
            </div>

            {/* Section Heading + Filters */}
            <div className="mt-8 sm:mt-10">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h2 className="text-[#F5F2EB] text-base sm:text-xl font-bold tracking-wider uppercase">
                        {roleHeading}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-md bg-[#14171F] border border-white/10 p-0.5 text-xs">
                            {(
                                [
                                    { key: "all", label: `All (${credits.length})` },
                                    { key: "movie", label: `Movies (${movieCount})` },
                                    { key: "tv", label: `Series (${tvCount})` },
                                ] as const
                            ).map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setMediaFilter(opt.key)}
                                    className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                        mediaFilter === opt.key
                                            ? "bg-[#D4AF37] text-[#0A0B0F] font-semibold"
                                            : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <select
                            aria-label="Sort credits"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortBy)}
                            className="rounded-md bg-[#14171F] border border-white/10 px-2.5 py-1.5 text-xs text-[#F5F2EB] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] cursor-pointer"
                        >
                            <option value="popular">Most Popular</option>
                            <option value="newest">Newest First</option>
                            <option value="rating">Highest Rated</option>
                        </select>
                    </div>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2.5" />
            </div>

            {/* Poster Grid */}
            {filteredCredits.length === 0 ? (
                <p className="text-sm sm:text-base text-[#A19B8F] py-16 text-center">
                    No {mediaFilter === "movie" ? "movies" : mediaFilter === "tv" ? "series" : "titles"}{" "}
                    found for {person.name} in this role.
                </p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-3 sm:gap-4 mt-6">
                    {filteredCredits.map((item, index) => {
                        const year = item.release_date?.slice(0, 4);
                        return (
                            <Link
                                key={`${item.media_type}-${item.id}`}
                                href={`/content/${item.media_type}/${item.id}`}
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
                                        {item.role_detail && role === "actor"
                                            ? ` · ${item.role_detail}`
                                            : item.media_type === "tv"
                                                ? " · Series"
                                                : ""}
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
