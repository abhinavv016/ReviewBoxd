"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import {
    AlertCircle,
    Film,
    History,
    Layers,
    RefreshCw,
    Send,
    Sparkles,
    Star,
    Tv,
} from "lucide-react";
import { CinemaLoader } from "@/components/ui/CinemaLoader";
import RecommendationCard, { AiRecommendationItem } from "./RecommendationCard";

type ActiveMode = "history" | "genre" | "ask";
type MediaFilter = "all" | "movie" | "tv";

interface SeedTitle {
    id: string;
    title: string;
    posterPath: string | null;
    mediaType: "movie" | "tv";
    releaseDate: string | null;
    rating: number;
}

interface TmdbGenre {
    id: number;
    name: string;
}

interface UnifiedGenreChip {
    key: string;
    name: string;
    movieIds: number[];
    tvIds: number[];
}

interface InterpretedFilters {
    mediaType?: string;
    genreNames?: string[];
    yearFrom?: number | null;
    yearTo?: number | null;
    similarTitles?: string[];
    count?: number;
}

const EXAMPLE_PROMPTS = [
    "Recommend me 10 movies similar to Interstellar",
    "Suggest 15 psychological thriller movies with mind-blowing endings",
    "Recommend underrated sci-fi movies released after 2015",
    "Suggest 10 TV series similar to Dark",
    "Recommend movies with exceptional cinematography",
    "Suggest some crime dramas similar to Breaking Bad",
];

const PAGE_BATCH_SIZE = 18;

let cachedGenresData: { movie: TmdbGenre[]; tv: TmdbGenre[] } | null = null;
let inflightGenresPromise: Promise<{ movie: TmdbGenre[]; tv: TmdbGenre[] }> | null = null;

function fetchGenresDeduplicated(): Promise<{ movie: TmdbGenre[]; tv: TmdbGenre[] }> {
    if (cachedGenresData) {
        return Promise.resolve(cachedGenresData);
    }
    if (inflightGenresPromise) {
        return inflightGenresPromise;
    }

    inflightGenresPromise = fetch("/api/recommendations/genres")
        .then(async (res) => {
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || "Failed to load genres.");
            }
            const parsed = {
                movie: Array.isArray(data.genres?.movie) ? (data.genres.movie as TmdbGenre[]) : [],
                tv: Array.isArray(data.genres?.tv) ? (data.genres.tv as TmdbGenre[]) : [],
            };
            cachedGenresData = parsed;
            return parsed;
        })
        .finally(() => {
            inflightGenresPromise = null;
        });

    return inflightGenresPromise;
}

export default function AskAiClient({
    initialWatchlistKeys,
}: {
    initialWatchlistKeys: string[];
}) {
    const [activeMode, setActiveMode] = useState<ActiveMode>("history");
    const [watchlistSet, setWatchlistSet] = useState<Set<string>>(
        () => new Set(initialWatchlistKeys)
    );

    // Option 1: Watch History state
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);
    const [historyEmptyReason, setHistoryEmptyReason] = useState<string | null>(null);
    const [seedTitles, setSeedTitles] = useState<SeedTitle[]>([]);
    const [historyRecs, setHistoryRecs] = useState<AiRecommendationItem[]>([]);
    const [historyFilter, setHistoryFilter] = useState<MediaFilter>("all");
    const [historyRefreshCount, setHistoryRefreshCount] = useState(0);
    const [historyVisibleCount, setHistoryVisibleCount] = useState(PAGE_BATCH_SIZE);

    // Option 2: Explore by Genre state
    const [genresLoading, setGenresLoading] = useState(false);
    const [genresError, setGenresError] = useState<string | null>(null);
    const [movieGenres, setMovieGenres] = useState<TmdbGenre[]>([]);
    const [tvGenres, setTvGenres] = useState<TmdbGenre[]>([]);
    const [selectedGenreKeys, setSelectedGenreKeys] = useState<string[]>([]);
    const [genreMediaType, setGenreMediaType] = useState<MediaFilter>("all");
    const [genreRecLoading, setGenreRecLoading] = useState(false);
    const [genreRecError, setGenreRecError] = useState<string | null>(null);
    const [genreRecs, setGenreRecs] = useState<AiRecommendationItem[]>([]);
    const [genreHasSearched, setGenreHasSearched] = useState(false);
    const [genreRefreshCount, setGenreRefreshCount] = useState(0);
    const [genreVisibleCount, setGenreVisibleCount] = useState(PAGE_BATCH_SIZE);
    const [genreResultFilter, setGenreResultFilter] = useState<MediaFilter>("all");

    // Option 3: Ask AI Directly state
    const [askPrompt, setAskPrompt] = useState("");
    const [lastAskedPrompt, setLastAskedPrompt] = useState("");
    const [askLoading, setAskLoading] = useState(false);
    const [askError, setAskError] = useState<string | null>(null);
    const [askRecs, setAskRecs] = useState<AiRecommendationItem[]>([]);
    const [askHasSearched, setAskHasSearched] = useState(false);
    const [askRefreshCount, setAskRefreshCount] = useState(0);
    const [askVisibleCount, setAskVisibleCount] = useState(PAGE_BATCH_SIZE);
    const [interpretedFilters, setInterpretedFilters] = useState<InterpretedFilters | null>(null);

    const handleWatchlistToggle = (key: string, nextState: boolean) => {
        setWatchlistSet((prev) => {
            const next = new Set(prev);
            if (nextState) {
                next.add(key);
            } else {
                next.delete(key);
            }
            return next;
        });
    };

    // Fetch Watch History Recommendations
    const fetchWatchHistoryRecommendations = async (refresh = 0) => {
        setHistoryLoading(true);
        setHistoryError(null);
        setHistoryEmptyReason(null);

        try {
            const url =
                refresh > 0
                    ? `/api/recommendations/watch-history?refresh=${refresh}`
                    : "/api/recommendations/watch-history";
            const res = await fetch(url);
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.error || "Failed to load recommendations.");
            }

            setSeedTitles(Array.isArray(data.seedTitles) ? data.seedTitles : []);
            setHistoryRecs(Array.isArray(data.recommendations) ? data.recommendations : []);
            setHistoryEmptyReason(data.emptyReason || null);
            setHistoryVisibleCount(PAGE_BATCH_SIZE);
        } catch (err) {
            setHistoryError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setHistoryLoading(false);
        }
    };

    const historyAutoFetchedRef = useRef(false);
    const genresAutoFetchedRef = useRef(false);

    const loadGenres = async () => {
        setGenresLoading(true);
        setGenresError(null);
        try {
            const genres = await fetchGenresDeduplicated();
            setMovieGenres(genres.movie);
            setTvGenres(genres.tv);
        } catch (err) {
            setGenresError(err instanceof Error ? err.message : "Failed to load genres.");
        } finally {
            setGenresLoading(false);
        }
    };

    useEffect(() => {
        if (activeMode === "history" && !historyAutoFetchedRef.current) {
            historyAutoFetchedRef.current = true;
            void fetchWatchHistoryRecommendations(0);
        }
    }, [activeMode]);

    // Fetch TMDB Genres once when Genre tab opens
    useEffect(() => {
        if (activeMode === "genre" && !genresAutoFetchedRef.current) {
            genresAutoFetchedRef.current = true;
            void loadGenres();
        }
    }, [activeMode]);

    // Client-side filtering for Watch History (no regeneration)
    const filteredHistoryRecs = useMemo(() => {
        if (historyFilter === "all") return historyRecs;
        return historyRecs.filter((r) => r.mediaType === historyFilter);
    }, [historyRecs, historyFilter]);

    // Build selectable genre chips based on selected format (Both, Movies, TV Series)
    const genreChips: UnifiedGenreChip[] = useMemo(() => {
        const chipMap = new Map<string, UnifiedGenreChip>();

        const CROSS_FORMAT_TV_FALLBACKS: Record<string, number[]> = {
            action: [10759],
            adventure: [10759],
            "science fiction": [10765],
            fantasy: [10765],
            thriller: [80, 9648],
            horror: [9648],
            romance: [18],
            war: [10768],
        };
        const CROSS_FORMAT_MOVIE_FALLBACKS: Record<string, number[]> = {
            "action & adventure": [28, 12],
            "sci-fi & fantasy": [878, 14],
            "war & politics": [10752],
        };
        // In "Both" mode, avoid cluttering with redundant combined TV labels when individual Movie labels already bridge them
        const HIDE_IN_BOTH_IF_MOVIE_EXISTS = new Set([
            "action & adventure",
            "sci-fi & fantasy",
            "war & politics",
        ]);

        const addGenre = (g: TmdbGenre, type: "movie" | "tv") => {
            const key = g.name.toLowerCase().trim();
            if (
                genreMediaType === "all" &&
                type === "tv" &&
                HIDE_IN_BOTH_IF_MOVIE_EXISTS.has(key) &&
                movieGenres.length > 0
            ) {
                return;
            }

            const existing = chipMap.get(key);
            if (existing) {
                if (type === "movie" && !existing.movieIds.includes(g.id)) {
                    existing.movieIds.push(g.id);
                }
                if (type === "tv" && !existing.tvIds.includes(g.id)) {
                    existing.tvIds.push(g.id);
                }
                return;
            }
            chipMap.set(key, {
                key,
                name: g.name,
                movieIds:
                    type === "movie"
                        ? [g.id]
                        : genreMediaType === "all"
                          ? [...(CROSS_FORMAT_MOVIE_FALLBACKS[key] || [])]
                          : [],
                tvIds:
                    type === "tv"
                        ? [g.id]
                        : genreMediaType === "all"
                          ? [...(CROSS_FORMAT_TV_FALLBACKS[key] || [])]
                          : [],
            });
        };

        if (genreMediaType === "all" || genreMediaType === "movie") {
            movieGenres.forEach((g) => addGenre(g, "movie"));
        }
        if (genreMediaType === "all" || genreMediaType === "tv") {
            tvGenres.forEach((g) => addGenre(g, "tv"));
        }

        return Array.from(chipMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [movieGenres, tvGenres, genreMediaType]);

    // Filter Explore by Genre results client-side without re-fetching
    const filteredGenreRecs = useMemo(() => {
        if (genreResultFilter === "all") return genreRecs;
        return genreRecs.filter((r) => r.mediaType === genreResultFilter);
    }, [genreRecs, genreResultFilter]);

    // Keep selected genre keys valid when media type changes
    useEffect(() => {
        const validKeys = new Set(genreChips.map((c) => c.key));
        setSelectedGenreKeys((prev) => prev.filter((k) => validKeys.has(k)));
    }, [genreChips]);

    const toggleGenreKey = (key: string) => {
        setSelectedGenreKeys((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
        );
    };

    const runGenreRecommend = async (refresh = 0) => {
        const selectedChips = genreChips.filter((c) => selectedGenreKeys.includes(c.key));
        if (selectedChips.length === 0) {
            setGenreRecError("Please select at least one genre first.");
            return;
        }

        const movieGenreIds = Array.from(new Set(selectedChips.flatMap((c) => c.movieIds)));
        const tvGenreIds = Array.from(new Set(selectedChips.flatMap((c) => c.tvIds)));
        const selectedGenreNames = selectedChips.map((c) => c.name);

        setGenreRecLoading(true);
        setGenreRecError(null);
        setGenreHasSearched(true);

        try {
            const res = await fetch("/api/recommendations/genre", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    movieGenreIds,
                    tvGenreIds,
                    selectedGenreNames,
                    mediaType: genreMediaType,
                    refreshVariation: refresh,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || "Failed to generate genre recommendations.");
            }
            setGenreRecs(Array.isArray(data.recommendations) ? data.recommendations : []);
            setGenreVisibleCount(PAGE_BATCH_SIZE);
            setGenreResultFilter("all");
        } catch (err) {
            setGenreRecError(err instanceof Error ? err.message : "Failed to generate recommendations.");
        } finally {
            setGenreRecLoading(false);
        }
    };

    const runAskPrompt = async (promptText: string, refresh = 0) => {
        const trimmed = promptText.trim();
        if (!trimmed) {
            setAskError("Please describe what kind of movie or series you're in the mood for.");
            return;
        }

        setAskLoading(true);
        setAskError(null);
        setAskHasSearched(true);
        setLastAskedPrompt(trimmed);

        try {
            const res = await fetch("/api/recommendations/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: trimmed,
                    refreshVariation: refresh,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || "Failed to generate recommendations.");
            }
            setAskRecs(Array.isArray(data.recommendations) ? data.recommendations : []);
            setInterpretedFilters(data.interpretedFilters || null);
            setAskVisibleCount(PAGE_BATCH_SIZE);
        } catch (err) {
            setAskError(err instanceof Error ? err.message : "Failed to process your request.");
        } finally {
            setAskLoading(false);
        }
    };

    const renderRecommendationsGrid = (
        items: AiRecommendationItem[],
        visibleCount: number,
        onLoadMore: () => void
    ) => {
        const visibleItems = items.slice(0, visibleCount);
        const hasMore = visibleItems.length < items.length;

        return (
            <div className="mt-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
                    {visibleItems.map((item) => (
                        <RecommendationCard
                            key={`${item.mediaType}:${item.id}`}
                            item={item}
                            inWatchlist={watchlistSet.has(`${item.mediaType}:${item.id}`)}
                            onWatchlistToggle={handleWatchlistToggle}
                        />
                    ))}
                </div>

                {hasMore && (
                    <div className="flex justify-center mt-8">
                        <button
                            type="button"
                            onClick={onLoadMore}
                            className="px-6 py-2.5 rounded-lg bg-[#1B1F2A] hover:bg-[#D4AF37] text-[#F5F2EB] hover:text-[#0A0B0F] border border-[#D4AF37]/40 text-xs sm:text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                        >
                            Show More ({items.length - visibleItems.length} remaining)
                        </button>
                    </div>
                )}
            </div>
        );
    };

    const modeCards: Array<{
        id: ActiveMode;
        title: string;
        description: string;
        Icon: typeof History;
    }> = [
        {
            id: "history",
            title: "Based on Your Watch History",
            description: "Discover movies and series based on what you’ve watched and loved.",
            Icon: History,
        },
        {
            id: "genre",
            title: "Explore by Genre",
            description: "Choose your favourite genres and discover something new.",
            Icon: Layers,
        },
        {
            id: "ask",
            title: "Ask AI Anything",
            description: "Tell us what you’re in the mood for, and let AI find your next favourite.",
            Icon: Sparkles,
        },
    ];

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pt-8 sm:pt-10 pb-16 text-[#F5F2EB]">
            {/* Hero Header */}
            <div className="flex flex-col gap-2">
                <div className="inline-flex items-center gap-2 text-[#D4AF37] text-xs font-bold tracking-[0.25em] uppercase">
                    <Sparkles className="w-4 h-4" />
                    <span>ASK AI</span>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#F5F2EB]">
                    Find your next favourite.
                </h1>
                <p className="text-sm text-[#A19B8F] max-w-2xl">
                    Personalized cinema recommendations powered by Gemini AI and verified directly against TMDB.
                </p>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-2" />
            </div>

            {/* 3 Primary Mode Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                {modeCards.map(({ id, title, description, Icon }) => {
                    const isActive = activeMode === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setActiveMode(id)}
                            className={`text-left rounded-xl p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 ${
                                isActive
                                    ? "bg-[#1B1F2A]/95 border-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.16)]"
                                    : "bg-[#14171F]/85 border-white/10 hover:border-[#D4AF37]/45 hover:bg-[#181C26]"
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div
                                    className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
                                        isActive
                                            ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37]"
                                            : "bg-[#1B1F2A] text-[#D4AF37] border-[#D4AF37]/25"
                                    }`}
                                >
                                    <Icon className="w-5 h-5" />
                                </div>
                                <span
                                    className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                        isActive
                                            ? "bg-[#D4AF37]/20 text-[#D4AF37]"
                                            : "bg-white/5 text-[#A19B8F]"
                                    }`}
                                >
                                    {isActive ? "Active" : "Select"}
                                </span>
                            </div>

                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-[#F5F2EB]">
                                    {title}
                                </h2>
                                <p className="text-xs sm:text-sm text-[#A19B8F] mt-1 leading-relaxed">
                                    {description}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Active Workspace Panel */}
            <div className="mt-8">
                {/* OPTION 1: BASED ON YOUR WATCH HISTORY */}
                {activeMode === "history" && (
                    <section>
                        {historyLoading ? (
                            <CinemaLoader compact />
                        ) : historyError ? (
                            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                                    <div>
                                        <h3 className="text-sm font-semibold text-[#F5F2EB]">
                                            Unable to load recommendations
                                        </h3>
                                        <p className="text-xs text-[#C7C1B5] mt-1">{historyError}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void fetchWatchHistoryRecommendations(historyRefreshCount)}
                                    className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : historyEmptyReason === "no-qualifying-history" ? (
                            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#14171F]/90 p-8 text-center">
                                <Sparkles className="w-8 h-8 text-[#D4AF37] mx-auto mb-3" />
                                <h3 className="text-lg font-semibold text-[#F5F2EB]">
                                    Rate more movies or series above 3 stars
                                </h3>
                                <p className="text-sm text-[#A19B8F] max-w-lg mx-auto mt-2">
                                    Ask AI uses your latest watched movies and TV series rated above 3 stars
                                    to tailor picks to your taste. Watch and rate a few favourites first, or
                                    try Explore by Genre / Ask AI Anything above.
                                </p>
                                <div className="flex flex-wrap justify-center gap-3 mt-5">
                                    <Link
                                        href="/movies"
                                        className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0A0B0F] text-xs font-bold uppercase tracking-wider"
                                    >
                                        Browse Movies
                                    </Link>
                                    <Link
                                        href="/series"
                                        className="px-4 py-2 rounded-lg bg-[#1B1F2A] border border-white/15 text-[#F5F2EB] text-xs font-bold uppercase tracking-wider hover:border-[#D4AF37]"
                                    >
                                        Browse Series
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Qualifying Seed Titles Strip */}
                                {seedTitles.length > 0 && (
                                    <div className="rounded-xl border border-white/10 bg-[#14171F]/80 p-4 sm:p-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                            <span className="text-xs font-bold uppercase tracking-wider text-[#A19B8F]">
                                                Based on your {seedTitles.length} recent favourite
                                                {seedTitles.length === 1 ? "" : "s"} (&gt; 3★)
                                            </span>
                                        </div>

                                        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                                            {seedTitles.map((seed) => (
                                                <Link
                                                    key={`${seed.mediaType}:${seed.id}`}
                                                    href={`/content/${seed.mediaType}/${seed.id}`}
                                                    prefetch={false}
                                                    className="group shrink-0 w-16 sm:w-[72px] flex flex-col gap-1"
                                                >
                                                    <div className="relative w-full aspect-[2/3] rounded-md overflow-hidden border border-white/15 group-hover:border-[#D4AF37] bg-[#1B1F2A] transition-colors">
                                                        {seed.posterPath ? (
                                                            <Image
                                                                src={seed.posterPath}
                                                                alt={seed.title}
                                                                fill
                                                                sizes="72px"
                                                                loading="lazy"
                                                                placeholder="blur"
                                                                blurDataURL={POSTER_BLUR_DATA_URL}
                                                                unoptimized={!isTmdbUrl(seed.posterPath)}
                                                                className="object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center p-1 text-[10px] text-center text-[#A19B8F]">
                                                                {seed.title}
                                                            </div>
                                                        )}
                                                        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#0A0B0F]/85 text-[10px] font-bold text-[#D4AF37]">
                                                            <Star className="w-2.5 h-2.5 fill-[#D4AF37]" />
                                                            {seed.rating}
                                                        </span>
                                                    </div>
                                                    <span className="text-[11px] text-[#C7C1B5] group-hover:text-[#F5F2EB] line-clamp-1">
                                                        {seed.title}
                                                    </span>
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Filter Bar + Refresh Button */}
                                <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
                                    <div className="inline-flex rounded-lg border border-[#D4AF37]/25 p-1 bg-[#14171F]/90">
                                        {(
                                            [
                                                { id: "all", label: `All (${historyRecs.length})` },
                                                {
                                                    id: "movie",
                                                    label: `Movies (${historyRecs.filter((r) => r.mediaType === "movie").length})`,
                                                },
                                                {
                                                    id: "tv",
                                                    label: `Series (${historyRecs.filter((r) => r.mediaType === "tv").length})`,
                                                },
                                            ] as const
                                        ).map((tab) => (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => {
                                                    setHistoryFilter(tab.id);
                                                    setHistoryVisibleCount(PAGE_BATCH_SIZE);
                                                }}
                                                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                                    historyFilter === tab.id
                                                        ? "bg-[#D4AF37] text-[#0A0B0F]"
                                                        : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const nextRefresh = historyRefreshCount + 1;
                                            setHistoryRefreshCount(nextRefresh);
                                            void fetchWatchHistoryRecommendations(nextRefresh);
                                        }}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B1F2A] hover:bg-[#252B3B] border border-[#D4AF37]/30 text-xs font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                                        <span>Refresh Recommendations</span>
                                    </button>
                                </div>

                                {filteredHistoryRecs.length === 0 ? (
                                    <div className="mt-6 rounded-xl border border-white/10 bg-[#14171F]/80 p-8 text-center text-sm text-[#A19B8F]">
                                        No recommendations in this filter. Try switching to All or refreshing!
                                    </div>
                                ) : (
                                    renderRecommendationsGrid(
                                        filteredHistoryRecs,
                                        historyVisibleCount,
                                        () => setHistoryVisibleCount((c) => c + PAGE_BATCH_SIZE)
                                    )
                                )}
                            </>
                        )}
                    </section>
                )}

                {/* OPTION 2: EXPLORE BY GENRE */}
                {activeMode === "genre" && (
                    <section>
                        <div className="rounded-xl border border-white/10 bg-[#14171F]/90 p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                <div>
                                    <h3 className="text-base font-semibold text-[#F5F2EB]">
                                        Choose Format & Select Genres
                                    </h3>
                                    <p className="text-xs text-[#A19B8F] mt-0.5">
                                        Pick Both, TV Series, or Movies — then select 2 to 5 genres below for combined AI picks.
                                    </p>
                                </div>

                                <div className="inline-flex rounded-lg border border-[#D4AF37]/25 p-1 bg-[#0E1118]">
                                    {(
                                        [
                                            { id: "all", label: "Both" },
                                            { id: "movie", label: "Movies" },
                                            { id: "tv", label: "TV Series" },
                                        ] as const
                                    ).map((tab) => (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setGenreMediaType(tab.id)}
                                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                                genreMediaType === tab.id
                                                    ? "bg-[#D4AF37] text-[#0A0B0F]"
                                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {genresLoading ? (
                                <CinemaLoader compact />
                            ) : genresError ? (
                                <div className="flex items-center justify-between gap-3 py-3 text-xs text-red-300">
                                    <span>{genresError}</span>
                                    <button
                                        type="button"
                                        onClick={() => void loadGenres()}
                                        className="px-3 py-1.5 rounded bg-[#D4AF37] text-[#0A0B0F] font-semibold cursor-pointer shrink-0"
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {genreChips.map((chip) => {
                                        const selected = selectedGenreKeys.includes(chip.key);
                                        return (
                                            <button
                                                key={chip.key}
                                                type="button"
                                                onClick={() => toggleGenreKey(chip.key)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                                                    selected
                                                        ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37] font-semibold shadow-sm"
                                                        : "bg-[#1B1F2A] text-[#C7C1B5] border-white/10 hover:border-[#D4AF37]/50 hover:text-[#F5F2EB]"
                                                }`}
                                            >
                                                {chip.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-white/10">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-[#A19B8F]">
                                        {selectedGenreKeys.length === 0
                                            ? "No genres selected (select 2–5 genres)"
                                            : `${selectedGenreKeys.length} genre${
                                                  selectedGenreKeys.length === 1 ? "" : "s"
                                              } selected`}
                                    </span>
                                    {selectedGenreKeys.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedGenreKeys([])}
                                            className="text-xs text-[#D4AF37] hover:underline cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    {genreHasSearched && genreRecs.length > 0 && !genreRecLoading && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const nextRefresh = genreRefreshCount + 1;
                                                setGenreRefreshCount(nextRefresh);
                                                void runGenreRecommend(nextRefresh);
                                            }}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B1F2A] hover:bg-[#252B3B] border border-[#D4AF37]/30 text-xs font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                                            <span>Refresh Recommendations</span>
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        disabled={genreRecLoading || selectedGenreKeys.length === 0}
                                        onClick={() => {
                                            setGenreRefreshCount(0);
                                            void runGenreRecommend(0);
                                        }}
                                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Sparkles className="w-4 h-4" />
                                        <span>
                                            {genreMediaType === "movie"
                                                ? "Recommend Movies"
                                                : genreMediaType === "tv"
                                                  ? "Recommend Series"
                                                  : "Recommend Both"}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {genreRecLoading ? (
                            <CinemaLoader compact />
                        ) : genreRecError ? (
                            <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-center gap-3 text-xs text-red-200">
                                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                                <span>{genreRecError}</span>
                            </div>
                        ) : genreHasSearched && genreRecs.length === 0 ? (
                            <div className="mt-6 rounded-xl border border-white/10 bg-[#14171F]/80 p-8 text-center text-sm text-[#A19B8F]">
                                No unseen recommendations found for that combination. Try adjusting your selected genres!
                            </div>
                        ) : genreRecs.length > 0 ? (
                            <div className="mt-6">
                                {genreRecs.some((r) => r.mediaType === "movie") &&
                                    genreRecs.some((r) => r.mediaType === "tv") && (
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="inline-flex rounded-lg border border-[#D4AF37]/25 p-1 bg-[#14171F]/90">
                                                {(
                                                    [
                                                        { id: "all", label: `All (${genreRecs.length})` },
                                                        {
                                                            id: "movie",
                                                            label: `Movies (${genreRecs.filter((r) => r.mediaType === "movie").length})`,
                                                        },
                                                        {
                                                            id: "tv",
                                                            label: `Series (${genreRecs.filter((r) => r.mediaType === "tv").length})`,
                                                        },
                                                    ] as const
                                                ).map((tab) => (
                                                    <button
                                                        key={tab.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setGenreResultFilter(tab.id);
                                                            setGenreVisibleCount(PAGE_BATCH_SIZE);
                                                        }}
                                                        className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                                            genreResultFilter === tab.id
                                                                ? "bg-[#D4AF37] text-[#0A0B0F]"
                                                                : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                                        }`}
                                                    >
                                                        {tab.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                {renderRecommendationsGrid(
                                    filteredGenreRecs,
                                    genreVisibleCount,
                                    () => setGenreVisibleCount((c) => c + PAGE_BATCH_SIZE)
                                )}
                            </div>
                        ) : null}
                    </section>
                )}

                {/* OPTION 3: ASK AI ANYTHING */}
                {activeMode === "ask" && (
                    <section>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                setAskRefreshCount(0);
                                void runAskPrompt(askPrompt, 0);
                            }}
                            className="rounded-xl border border-[#D4AF37]/25 bg-[#14171F]/90 p-5 sm:p-6"
                        >
                            <label
                                htmlFor="ask-ai-prompt"
                                className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-2"
                            >
                                Ask AI Anything
                            </label>
                            <textarea
                                id="ask-ai-prompt"
                                rows={3}
                                value={askPrompt}
                                onChange={(e) => setAskPrompt(e.target.value)}
                                onKeyDown={(e) => {
                                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                                        e.preventDefault();
                                        setAskRefreshCount(0);
                                        void runAskPrompt(askPrompt, 0);
                                    }
                                }}
                                placeholder="e.g. Recommend me 10 movies similar to Interstellar…"
                                className="w-full rounded-lg bg-[#0E1118] border border-white/15 px-4 py-3 text-sm text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] resize-y"
                            />

                            {/* Example Prompt Chips */}
                            <div className="mt-3 flex flex-wrap gap-2">
                                {EXAMPLE_PROMPTS.map((sample) => (
                                    <button
                                        key={sample}
                                        type="button"
                                        onClick={() => {
                                            setAskPrompt(sample);
                                            setAskRefreshCount(0);
                                            void runAskPrompt(sample, 0);
                                        }}
                                        className="text-left px-2.5 py-1 rounded-md bg-[#1B1F2A] hover:bg-[#252B3B] border border-white/10 hover:border-[#D4AF37]/40 text-[11px] text-[#C7C1B5] hover:text-[#F5F2EB] transition-colors cursor-pointer"
                                    >
                                        {sample}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-white/10">
                                <span className="text-[11px] text-[#A19B8F]">
                                    Tip: Specify a count (e.g. 10 or 15) — defaults to 20 verified picks.
                                </span>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    {askHasSearched && askRecs.length > 0 && !askLoading && lastAskedPrompt && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const nextRefresh = askRefreshCount + 1;
                                                setAskRefreshCount(nextRefresh);
                                                void runAskPrompt(lastAskedPrompt, nextRefresh);
                                            }}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B1F2A] hover:bg-[#252B3B] border border-[#D4AF37]/30 text-xs font-semibold text-[#F5F2EB] transition-colors cursor-pointer"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
                                            <span>Refresh Recommendations</span>
                                        </button>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={askLoading || !askPrompt.trim()}
                                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>Generate</span>
                                    </button>
                                </div>
                            </div>
                        </form>

                        {askLoading ? (
                            <CinemaLoader compact />
                        ) : askError ? (
                            <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 flex items-center gap-3 text-xs text-red-200">
                                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                                <span>{askError}</span>
                            </div>
                        ) : askHasSearched && askRecs.length === 0 ? (
                            <div className="mt-6 rounded-xl border border-white/10 bg-[#14171F]/80 p-8 text-center text-sm text-[#A19B8F]">
                                No matching titles found for that prompt. Try broadening the year range or phrasing!
                            </div>
                        ) : askRecs.length > 0 ? (
                            <div className="mt-6">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A19B8F]">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold text-[#F5F2EB]">
                                            {askRecs.length} Verified Picks
                                        </span>
                                        {interpretedFilters?.mediaType && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1B1F2A] border border-white/10">
                                                {interpretedFilters.mediaType === "movie" ? (
                                                    <Film className="w-3 h-3 text-[#D4AF37]" />
                                                ) : interpretedFilters.mediaType === "tv" ? (
                                                    <Tv className="w-3 h-3 text-[#D4AF37]" />
                                                ) : (
                                                    <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                                                )}
                                                {interpretedFilters.mediaType === "all"
                                                    ? "Movies & Series"
                                                    : interpretedFilters.mediaType === "movie"
                                                      ? "Movies"
                                                      : "Series"}
                                            </span>
                                        )}
                                        {interpretedFilters?.genreNames?.map((g) => (
                                            <span
                                                key={g}
                                                className="px-2 py-0.5 rounded bg-[#1B1F2A] border border-white/10"
                                            >
                                                {g}
                                            </span>
                                        ))}
                                        {interpretedFilters?.yearFrom && (
                                            <span className="px-2 py-0.5 rounded bg-[#1B1F2A] border border-white/10">
                                                From {interpretedFilters.yearFrom}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {renderRecommendationsGrid(askRecs, askVisibleCount, () =>
                                    setAskVisibleCount((c) => c + PAGE_BATCH_SIZE)
                                )}
                            </div>
                        ) : null}
                    </section>
                )}
            </div>
        </div>
    );
}
