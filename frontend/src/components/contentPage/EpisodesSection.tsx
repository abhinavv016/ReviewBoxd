"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Eye,
    Film,
    MessageSquare,
    Star,
    Trash2,
} from "lucide-react";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import type { TvEpisodeItem } from "@/app/api/tv/season/route";

export interface SeasonSummary {
    season_number: number;
    name: string;
    episode_count: number;
    air_date?: string | null;
}

interface EpisodeReviewItem {
    id: number;
    tvId: string;
    seasonNumber: number;
    episodeNumber: number;
    episodeName: string | null;
    content: string;
    rating: number | null;
    username: string;
    updatedAt: string;
}

interface EpisodeStats {
    avgRating: number | null;
    ratingCount: number;
    reviewCount: number;
}

function formatAirDate(dateStr?: string | null): string | null {
    if (!dateStr) return null;
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function padTwo(n: number): string {
    return String(n).padStart(2, "0");
}

function getLocalTodayIso(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

function isEpisodeUnreleased(airDate: string | null | undefined, todayIso: string): boolean {
    if (!airDate) return true;
    return airDate > todayIso;
}

function HalfStarPicker({
    value,
    onChange,
    disabled = false,
}: {
    value: number | null;
    onChange: (next: number | null) => void;
    disabled?: boolean;
}) {
    const [hovered, setHovered] = useState<number | null>(null);
    const displayValue = hovered ?? value ?? 0;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <div
                className="inline-flex items-center gap-0.5"
                onMouseLeave={() => setHovered(null)}
                role="group"
                aria-label="Rate episode out of 5 stars"
            >
                {[1, 2, 3, 4, 5].map((starIndex) => {
                    const fillPercent =
                        displayValue >= starIndex
                            ? 100
                            : displayValue >= starIndex - 0.5
                              ? 50
                              : 0;

                    return (
                        <div
                            key={starIndex}
                            className="relative w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center"
                        >
                            {/* Empty base star */}
                            <Star
                                size={22}
                                className="text-white/20"
                                strokeWidth={1.75}
                            />
                            {/* Gold clipped fill */}
                            {fillPercent > 0 && (
                                <div
                                    className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-start"
                                    style={{ width: `${fillPercent}%` }}
                                >
                                    <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center shrink-0">
                                        <Star
                                            size={22}
                                            className="fill-[#D4AF37] text-[#D4AF37]"
                                            strokeWidth={1.75}
                                        />
                                    </div>
                                </div>
                            )}
                            {/* Left half hitbox */}
                            <button
                                type="button"
                                disabled={disabled}
                                aria-label={`Rate ${starIndex - 0.5} stars`}
                                onMouseEnter={() => setHovered(starIndex - 0.5)}
                                onClick={() => onChange(starIndex - 0.5)}
                                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer disabled:cursor-not-allowed"
                            />
                            {/* Right half hitbox */}
                            <button
                                type="button"
                                disabled={disabled}
                                aria-label={`Rate ${starIndex} stars`}
                                onMouseEnter={() => setHovered(starIndex)}
                                onClick={() => onChange(starIndex)}
                                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer disabled:cursor-not-allowed"
                            />
                        </div>
                    );
                })}
            </div>
            <span className="text-xs font-semibold text-[#D4AF37] min-w-[44px]">
                {displayValue > 0 ? `${displayValue} / 5` : "Unrated"}
            </span>
            {value !== null && !disabled && (
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className="text-[11px] text-[#7B776E] hover:text-[#F5F2EB] transition-colors cursor-pointer"
                >
                    Clear
                </button>
            )}
        </div>
    );
}

export default function EpisodesSection({
    tvId,
    seasons,
}: {
    tvId: string;
    seasons: SeasonSummary[];
}) {
    const { data: session } = useSession();
    const currentUsername = session?.user?.username || null;

    const orderedSeasons = useMemo(() => {
        const valid = (seasons || []).filter(
            (s) => typeof s?.season_number === "number" && (s.episode_count ?? 0) > 0
        );
        const regular = valid
            .filter((s) => s.season_number > 0)
            .sort((a, b) => a.season_number - b.season_number);
        const specials = valid.filter((s) => s.season_number === 0);
        return [...regular, ...specials];
    }, [seasons]);

    const defaultSeason = orderedSeasons[0]?.season_number ?? 1;
    const [activeSeason, setActiveSeason] = useState<number>(defaultSeason);

    const [episodesCache, setEpisodesCache] = useState<Record<number, TvEpisodeItem[]>>({});
    const [loadingEpisodes, setLoadingEpisodes] = useState<boolean>(false);
    const [episodesError, setEpisodesError] = useState<string | null>(null);

    const [reviews, setReviews] = useState<EpisodeReviewItem[]>([]);
    const [statsMap, setStatsMap] = useState<Record<number, EpisodeStats>>({});
    const [loadingReviews, setLoadingReviews] = useState<boolean>(false);

    const [expandedEp, setExpandedEp] = useState<number | null>(null);
    const [draftRating, setDraftRating] = useState<number | null>(null);
    const [draftContent, setDraftContent] = useState<string>("");
    const [savingEp, setSavingEp] = useState<number | null>(null);
    const [deletingEp, setDeletingEp] = useState<number | null>(null);
    const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

    // Episode & Season watch tracking state
    const [watchedKeys, setWatchedKeys] = useState<Set<string>>(() => new Set());
    const [bySeasonWatched, setBySeasonWatched] = useState<Record<number, number>>({});
    const [totalWatched, setTotalWatched] = useState<number>(0);
    const [togglingEp, setTogglingEp] = useState<number | null>(null);
    const [togglingSeason, setTogglingSeason] = useState<boolean>(false);

    const applyWatchSummary = useCallback(
        (data: { watchedKeys?: string[]; bySeason?: Record<number, number>; totalWatched?: number }) => {
            if (Array.isArray(data.watchedKeys)) {
                setWatchedKeys(new Set(data.watchedKeys));
            }
            if (data.bySeason && typeof data.bySeason === "object") {
                setBySeasonWatched(data.bySeason);
            }
            if (typeof data.totalWatched === "number") {
                setTotalWatched(data.totalWatched);
            }
        },
        []
    );

    const fetchWatchStatus = useCallback(async () => {
        if (!session?.user?.id) {
            setWatchedKeys(new Set());
            setBySeasonWatched({});
            setTotalWatched(0);
            return;
        }
        try {
            const res = await fetch(
                `/api/episode-watch?tvId=${encodeURIComponent(tvId)}`,
                { cache: "no-store" }
            );
            if (!res.ok) return;
            const data = await res.json();
            applyWatchSummary(data);
        } catch {
            // Keep existing state on transient error
        }
    }, [tvId, session?.user?.id, applyWatchSummary]);

    useEffect(() => {
        void fetchWatchStatus();
    }, [fetchWatchStatus]);

    // Sync live when user toggles Watch/Unwatch on the main MediaActionCard
    useEffect(() => {
        const handleSeriesWatched = (event: Event) => {
            const custom = event as CustomEvent<{ mediaId?: string; watched?: boolean }>;
            if (custom.detail?.mediaId === tvId) {
                void fetchWatchStatus();
            }
        };
        window.addEventListener("rb:series-watched-updated", handleSeriesWatched);
        return () => window.removeEventListener("rb:series-watched-updated", handleSeriesWatched);
    }, [tvId, fetchWatchStatus]);

    const fetchSeasonEpisodes = useCallback(
        async (seasonNum: number) => {
            if (episodesCache[seasonNum]) return;
            setLoadingEpisodes(true);
            setEpisodesError(null);
            try {
                const res = await fetch(
                    `/api/tv/season?id=${encodeURIComponent(tvId)}&season=${seasonNum}`
                );
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data?.error || "Failed to load episodes");
                }
                const list: TvEpisodeItem[] = Array.isArray(data?.episodes) ? data.episodes : [];
                setEpisodesCache((prev) => ({ ...prev, [seasonNum]: list }));
            } catch (err) {
                setEpisodesError(
                    err instanceof Error ? err.message : "Failed to load episodes"
                );
            } finally {
                setLoadingEpisodes(false);
            }
        },
        [tvId, episodesCache]
    );

    const fetchSeasonReviews = useCallback(
        async (seasonNum: number) => {
            setLoadingReviews(true);
            try {
                const res = await fetch(
                    `/api/episode-review?tvId=${encodeURIComponent(tvId)}&season=${seasonNum}`,
                    { cache: "no-store" }
                );
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data?.reviews)) {
                    setReviews(data.reviews);
                }
                if (data?.stats && typeof data.stats === "object") {
                    setStatsMap(data.stats);
                }
            } catch {
                // Keep existing state on transient error
            } finally {
                setLoadingReviews(false);
            }
        },
        [tvId]
    );

    useEffect(() => {
        if (orderedSeasons.length === 0) return;
        setExpandedEp(null);
        setFeedback(null);
        void fetchSeasonEpisodes(activeSeason);
        void fetchSeasonReviews(activeSeason);
    }, [activeSeason, orderedSeasons.length, fetchSeasonEpisodes, fetchSeasonReviews]);

    if (orderedSeasons.length === 0) return null;

    const episodes = episodesCache[activeSeason] || [];

    const getEpisodeReviews = (epNum: number) =>
        reviews.filter((r) => r.episodeNumber === epNum);

    const getMyEpisodeReview = (epNum: number) => {
        if (!currentUsername) return undefined;
        return reviews.find(
            (r) => r.episodeNumber === epNum && r.username === currentUsername
        );
    };

    const handleToggleExpand = (epNum: number) => {
        setFeedback(null);
        if (expandedEp === epNum) {
            setExpandedEp(null);
            return;
        }
        const mine = getMyEpisodeReview(epNum);
        setDraftRating(mine?.rating ?? null);
        setDraftContent(mine?.content ?? "");
        setExpandedEp(epNum);
    };

    const handleSave = async (ep: TvEpisodeItem) => {
        if (!session) {
            setFeedback({ type: "err", msg: "Please sign in to rate or review episodes." });
            return;
        }
        if (draftRating === null && draftContent.trim().length === 0) {
            setFeedback({ type: "err", msg: "Add a star rating or write a review first." });
            return;
        }

        setSavingEp(ep.episode_number);
        setFeedback(null);
        try {
            const res = await fetch("/api/episode-review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    tvId,
                    seasonNumber: activeSeason,
                    episodeNumber: ep.episode_number,
                    episodeName: ep.name,
                    rating: draftRating,
                    content: draftContent.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || "Failed to save episode review");
            }
            await Promise.all([
                fetchSeasonReviews(activeSeason),
                fetchWatchStatus(),
            ]);
            setFeedback({ type: "ok", msg: "Episode review saved & marked watched!" });
        } catch (err) {
            setFeedback({
                type: "err",
                msg: err instanceof Error ? err.message : "Failed to save episode review",
            });
        } finally {
            setSavingEp(null);
        }
    };

    const handleDelete = async (epNum: number) => {
        if (!session) return;
        setDeletingEp(epNum);
        setFeedback(null);
        try {
            const res = await fetch(
                `/api/episode-review?tvId=${encodeURIComponent(tvId)}&season=${activeSeason}&episode=${epNum}`,
                { method: "DELETE" }
            );
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.error || "Failed to delete review");
            }
            setDraftRating(null);
            setDraftContent("");
            await fetchSeasonReviews(activeSeason);
            setFeedback({ type: "ok", msg: "Episode review deleted." });
        } catch (err) {
            setFeedback({
                type: "err",
                msg: err instanceof Error ? err.message : "Failed to delete review",
            });
        } finally {
            setDeletingEp(null);
        }
    };

    const handleToggleEpisodeWatch = async (
        e: React.MouseEvent,
        epNum: number
    ) => {
        e.stopPropagation();
        if (!session) {
            alert("Please sign in to track watched episodes.");
            return;
        }
        if (togglingEp !== null || togglingSeason) return;

        const key = `${activeSeason}:${epNum}`;
        const prevWatched = watchedKeys.has(key);

        // Optimistic update
        const nextSet = new Set(watchedKeys);
        if (prevWatched) nextSet.delete(key);
        else nextSet.add(key);
        setWatchedKeys(nextSet);
        setBySeasonWatched((prev) => ({
            ...prev,
            [activeSeason]: Math.max(0, (prev[activeSeason] ?? 0) + (prevWatched ? -1 : 1)),
        }));
        setTotalWatched((prev) => Math.max(0, prev + (prevWatched ? -1 : 1)));

        setTogglingEp(epNum);
        try {
            const res = await fetch("/api/episode-watch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "toggleEpisode",
                    tvId,
                    seasonNumber: activeSeason,
                    episodeNumber: epNum,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || "Failed to update episode status");
            }
            applyWatchSummary(data);
        } catch {
            void fetchWatchStatus();
        } finally {
            setTogglingEp(null);
        }
    };

    const todayIso = useMemo(() => getLocalTodayIso(), []);
    const releasedEpisodes = useMemo(
        () => episodes.filter((ep) => !isEpisodeUnreleased(ep.air_date, todayIso)),
        [episodes, todayIso]
    );

    const handleToggleWholeSeason = async (markWatched: boolean) => {
        if (!session) {
            alert("Please sign in to track watched seasons.");
            return;
        }
        const targetEpisodes = markWatched ? releasedEpisodes : episodes;
        if (togglingSeason || targetEpisodes.length === 0) return;

        setTogglingSeason(true);
        try {
            const res = await fetch("/api/episode-watch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "setSeason",
                    tvId,
                    seasonNumber: activeSeason,
                    episodes: targetEpisodes.map((ep) => ep.episode_number),
                    watched: markWatched,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || "Failed to update season status");
            }
            applyWatchSummary(data);
        } catch {
            void fetchWatchStatus();
        } finally {
            setTogglingSeason(false);
        }
    };

    const totalSeriesEpisodes = orderedSeasons
        .filter((s) => s.season_number > 0)
        .reduce((acc, s) => acc + (s.episode_count || 0), 0);
    const activeSeasonWatchedCount = releasedEpisodes.filter((ep) =>
        watchedKeys.has(`${activeSeason}:${ep.episode_number}`)
    ).length;
    const isWholeSeasonWatched =
        releasedEpisodes.length > 0 &&
        activeSeasonWatchedCount === releasedEpisodes.length;
    const seasonProgressPct =
        releasedEpisodes.length > 0
            ? Math.min(
                  100,
                  Math.round((activeSeasonWatchedCount / releasedEpisodes.length) * 100)
              )
            : 0;
    const regularWatchedTotal = orderedSeasons
        .filter((s) => s.season_number > 0)
        .reduce((acc, s) => acc + (bySeasonWatched[s.season_number] ?? 0), 0);
    const seriesProgressPct =
        totalSeriesEpisodes > 0
            ? Math.min(100, Math.round((regularWatchedTotal / totalSeriesEpisodes) * 100))
            : 0;

    return (
        <section className="mt-12 sm:mt-16 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <div className="flex items-center gap-3">
                    <h2>EPISODES &amp; REVIEWS</h2>
                    <span className="text-xs font-normal normal-case tracking-normal text-[#7B776E]">
                        {orderedSeasons.length} {orderedSeasons.length === 1 ? "season" : "seasons"}
                    </span>
                </div>
                {session && totalSeriesEpisodes > 0 && (
                    <div className="flex items-center gap-2.5 normal-case tracking-normal">
                        <span className="text-xs font-medium text-[#34D399]">
                            {regularWatchedTotal} / {totalSeriesEpisodes} watched ({seriesProgressPct}%)
                        </span>
                        <div className="w-24 sm:w-32 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#34D399] transition-all duration-300"
                                style={{ width: `${seriesProgressPct}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            {/* Season selector pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 mb-2">
                {orderedSeasons.map((season) => {
                    const isActive = season.season_number === activeSeason;
                    const seasonWatched = bySeasonWatched[season.season_number] ?? 0;
                    const seasonComplete =
                        season.episode_count > 0 && seasonWatched >= season.episode_count;
                    const label =
                        season.season_number === 0
                            ? season.name || "Specials"
                            : `Season ${season.season_number}`;
                    return (
                        <button
                            key={season.season_number}
                            type="button"
                            onClick={() => setActiveSeason(season.season_number)}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                                isActive
                                    ? "bg-[#D4AF37] text-[#0A0B0F] border-[#D4AF37] font-semibold"
                                    : seasonComplete
                                      ? "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40 hover:border-[#10B981]"
                                      : "bg-[#14171F]/85 text-[#A19B8F] border-[#D4AF37]/20 hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]"
                            }`}
                        >
                            {seasonComplete && (
                                <Check
                                    size={13}
                                    className={isActive ? "text-[#0A0B0F]" : "text-[#34D399]"}
                                />
                            )}
                            <span>{label}</span>
                            <span
                                className={`text-[11px] ${
                                    isActive
                                        ? "text-[#0A0B0F]/75"
                                        : seasonComplete
                                          ? "text-[#34D399]/80"
                                          : "text-[#7B776E]"
                                }`}
                            >
                                ({session && seasonWatched > 0
                                    ? `${seasonWatched}/${season.episode_count}`
                                    : season.episode_count})
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Season Progress & Mark Whole Season Watched Bar */}
            {episodes.length > 0 && (
                <div className="mb-3 rounded-lg bg-[#14171F]/70 border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-[180px]">
                        <span className="text-xs text-[#A19B8F] whitespace-nowrap">
                            {activeSeason === 0 ? "Specials" : `Season ${activeSeason}`}:{" "}
                            <span className="font-semibold text-[#F5F2EB]">
                                {session && releasedEpisodes.length > 0
                                    ? `${activeSeasonWatchedCount} / ${releasedEpisodes.length}`
                                    : `${episodes.length} episodes`}
                            </span>
                            {session && releasedEpisodes.length > 0 && " released watched"}
                        </span>
                        {session && releasedEpisodes.length > 0 && (
                            <div className="flex-1 max-w-[180px] h-1.5 rounded-full bg-white/10 overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                                    style={{ width: `${seasonProgressPct}%` }}
                                />
                            </div>
                        )}
                    </div>

                    {releasedEpisodes.length > 0 ? (
                        <button
                            type="button"
                            disabled={togglingSeason}
                            onClick={() => void handleToggleWholeSeason(!isWholeSeasonWatched)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                                isWholeSeasonWatched
                                    ? "bg-[#10B981] text-[#0A0B0F] border-[#10B981] hover:bg-[#059669]"
                                    : "bg-[#10B981]/10 text-[#34D399] border-[#10B981]/40 hover:bg-[#10B981]/20"
                            }`}
                        >
                            {isWholeSeasonWatched ? (
                                <CheckCircle2 size={14} />
                            ) : (
                                <Eye size={14} />
                            )}
                            <span>
                                {togglingSeason
                                    ? "Updating..."
                                    : isWholeSeasonWatched
                                      ? "Season Watched · Unmark"
                                      : "Mark Season Watched"}
                            </span>
                        </button>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-2.5 py-1 text-xs font-semibold text-[#D4AF37]">
                            <Clock size={13} />
                            <span>To Be Released</span>
                        </span>
                    )}
                </div>
            )}

            {loadingEpisodes && episodes.length === 0 ? (
                <div className="flex flex-col gap-3 py-4">
                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            className="h-24 rounded-lg bg-[#14171F]/70 border border-white/5 animate-pulse"
                        />
                    ))}
                </div>
            ) : episodesError ? (
                <p className="text-sm text-red-300 py-4">{episodesError}</p>
            ) : episodes.length === 0 ? (
                <p className="text-sm text-[#7B776E] py-6">
                    No episode information available for this season yet.
                </p>
            ) : (
                <div className="flex flex-col gap-3">
                    {episodes.map((ep) => {
                        const isExpanded = expandedEp === ep.episode_number;
                        const epCode = `S${padTwo(activeSeason)}E${padTwo(ep.episode_number)}`;
                        const epStats = statsMap[ep.episode_number];
                        const epReviews = getEpisodeReviews(ep.episode_number);
                        const writtenReviews = epReviews.filter(
                            (r) => r.content.trim().length > 0
                        );
                        const myReview = getMyEpisodeReview(ep.episode_number);
                        const airDate = formatAirDate(ep.air_date);
                        const isUnreleased = isEpisodeUnreleased(ep.air_date, todayIso);
                        const isWatched =
                            !isUnreleased &&
                            watchedKeys.has(`${activeSeason}:${ep.episode_number}`);

                        return (
                            <div
                                key={`${activeSeason}-${ep.episode_number}`}
                                className={`rounded-lg border transition-colors overflow-hidden ${
                                    isExpanded
                                        ? "bg-[#14171F] border-[#D4AF37]/45"
                                        : isWatched
                                          ? "bg-[#14171F]/85 border-[#10B981]/35 hover:border-[#10B981]/60"
                                          : "bg-[#14171F]/80 border-white/10 hover:border-[#D4AF37]/30"
                                }`}
                            >
                                {/* Episode Header Row */}
                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handleToggleExpand(ep.episode_number)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            handleToggleExpand(ep.episode_number);
                                        }
                                    }}
                                    aria-expanded={isExpanded}
                                    className="w-full text-left p-3 sm:p-4 flex flex-col sm:flex-row gap-3.5 sm:gap-4 cursor-pointer group"
                                >
                                    {/* Still thumbnail */}
                                    <div className="relative w-full sm:w-40 aspect-video shrink-0 rounded-md overflow-hidden bg-[#1B1F2A] border border-white/10 flex items-center justify-center">
                                        {ep.still_path ? (
                                            <Image
                                                src={ep.still_path}
                                                alt={`${epCode} ${ep.name}`}
                                                fill
                                                unoptimized
                                                sizes="(max-width: 640px) 100vw, 160px"
                                                placeholder="blur"
                                                blurDataURL={POSTER_BLUR_DATA_URL}
                                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : (
                                            <Film className="w-7 h-7 text-[#D4AF37]/45" />
                                        )}
                                        <span className="absolute top-1.5 left-1.5 rounded bg-[#0A0B0F]/85 border border-[#D4AF37]/35 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#D4AF37]">
                                            {epCode}
                                        </span>
                                    </div>

                                    {/* Metadata */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                                        <div>
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <h3 className="text-sm sm:text-base font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors leading-snug">
                                                    {ep.name}
                                                </h3>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {isUnreleased ? (
                                                        <span className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold border bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/30">
                                                            <Clock size={12} />
                                                            <span>To Be Released</span>
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={togglingEp === ep.episode_number || togglingSeason}
                                                            onClick={(e) =>
                                                                void handleToggleEpisodeWatch(e, ep.episode_number)
                                                            }
                                                            aria-pressed={isWatched}
                                                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                                                                isWatched
                                                                    ? "bg-[#10B981] text-[#0A0B0F] border-[#10B981] hover:bg-[#059669]"
                                                                    : "bg-[#0E1118] text-[#A19B8F] border-white/15 hover:border-[#10B981]/60 hover:text-[#34D399]"
                                                            }`}
                                                        >
                                                            {isWatched ? (
                                                                <Check size={12} strokeWidth={3} />
                                                            ) : (
                                                                <Eye size={12} />
                                                            )}
                                                            <span>{isWatched ? "Watched" : "Watch"}</span>
                                                        </button>
                                                    )}
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37]">
                                                        <MessageSquare size={13} />
                                                        <span>
                                                            {isExpanded
                                                                ? "Hide"
                                                                : isUnreleased
                                                                  ? "Info"
                                                                  : writtenReviews.length > 0
                                                                    ? `${writtenReviews.length} ${writtenReviews.length === 1 ? "Review" : "Reviews"}`
                                                                    : "Review"}
                                                        </span>
                                                        {isExpanded ? (
                                                            <ChevronUp size={14} />
                                                        ) : (
                                                            <ChevronDown size={14} />
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] sm:text-xs text-[#A19B8F]">
                                                {airDate && <span>{airDate}</span>}
                                                {ep.runtime && (
                                                    <span>· {ep.runtime}m</span>
                                                )}
                                                {ep.vote_average > 0 && (
                                                    <span className="text-[#D7D2C8]">
                                                        · TMDB ★ {ep.vote_average.toFixed(1)}
                                                    </span>
                                                )}
                                                {epStats?.avgRating !== null &&
                                                    epStats?.avgRating !== undefined && (
                                                        <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                                                            ★ {epStats.avgRating.toFixed(1)} / 5 ({epStats.ratingCount})
                                                        </span>
                                                    )}
                                                {myReview?.rating !== null &&
                                                    myReview?.rating !== undefined && (
                                                        <span className="rounded bg-[#10B981]/15 border border-[#10B981]/35 px-1.5 py-0.5 text-[10px] font-semibold text-[#34D399]">
                                                            You: ★ {myReview.rating}
                                                        </span>
                                                    )}
                                            </div>
                                        </div>

                                        {ep.overview && (
                                            <p className="text-xs sm:text-sm text-[#A19B8F] line-clamp-2 leading-relaxed">
                                                {ep.overview}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Expandable Review Drawer */}
                                <AnimatePresence initial={false}>
                                    {isExpanded && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.22, ease: "easeOut" }}
                                            className="overflow-hidden border-t border-[#D4AF37]/15 bg-[#0E1118]/80"
                                        >
                                            <div className="p-4 sm:p-5 flex flex-col gap-5">
                                                {ep.overview && (
                                                    <p className="text-xs sm:text-sm text-[#D7D2C8] leading-relaxed">
                                                        {ep.overview}
                                                    </p>
                                                )}

                                                {/* Write / Edit Your Episode Review (hidden until released) */}
                                                {isUnreleased ? (
                                                    <div className="rounded-lg bg-[#14171F] border border-[#D4AF37]/25 p-4 flex items-center gap-2.5 text-xs sm:text-sm text-[#A19B8F]">
                                                        <Clock size={16} className="text-[#D4AF37] shrink-0" />
                                                        <span>
                                                            To be released
                                                            {airDate ? ` on ${airDate}` : ""}. Tracking and reviews will unlock once it airs.
                                                        </span>
                                                    </div>
                                                ) : (
                                                <div className="rounded-lg bg-[#14171F] border border-[#D4AF37]/25 p-4 flex flex-col gap-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                                                            {myReview
                                                                ? `Edit Your Review · ${epCode}`
                                                                : `Rate & Review ${epCode}`}
                                                        </span>
                                                        {myReview && (
                                                            <button
                                                                type="button"
                                                                disabled={deletingEp === ep.episode_number}
                                                                onClick={() => void handleDelete(ep.episode_number)}
                                                                className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors cursor-pointer disabled:opacity-50"
                                                            >
                                                                <Trash2 size={13} />
                                                                <span>
                                                                    {deletingEp === ep.episode_number
                                                                        ? "Deleting..."
                                                                        : "Delete"}
                                                                </span>
                                                            </button>
                                                        )}
                                                    </div>

                                                    {session ? (
                                                        <>
                                                            <HalfStarPicker
                                                                value={draftRating}
                                                                onChange={setDraftRating}
                                                                disabled={savingEp === ep.episode_number}
                                                            />
                                                            <textarea
                                                                rows={3}
                                                                maxLength={2000}
                                                                placeholder={`Share your thoughts on "${ep.name}"...`}
                                                                value={draftContent}
                                                                onChange={(e) => {
                                                                    setFeedback(null);
                                                                    setDraftContent(e.target.value);
                                                                }}
                                                                className="w-full rounded-lg p-3 text-xs sm:text-sm text-[#F5F2EB] bg-[#0A0B0F] border border-white/15 focus:outline-none focus:ring-1 focus:ring-[#D4AF37] placeholder-[#7B776E] resize-y"
                                                            />
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="text-xs">
                                                                    {feedback && (
                                                                        <span
                                                                            className={
                                                                                feedback.type === "ok"
                                                                                    ? "text-[#34D399]"
                                                                                    : "text-red-300"
                                                                            }
                                                                        >
                                                                            {feedback.msg}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    disabled={savingEp === ep.episode_number}
                                                                    onClick={() => void handleSave(ep)}
                                                                    className="px-4 py-1.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] text-xs sm:text-sm font-semibold text-[#0A0B0F] transition-colors cursor-pointer disabled:opacity-60"
                                                                >
                                                                    {savingEp === ep.episode_number
                                                                        ? "Saving..."
                                                                        : myReview
                                                                          ? "Update Review"
                                                                          : "Save Review"}
                                                                </button>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <p className="text-xs sm:text-sm text-[#A19B8F]">
                                                            <Link
                                                                href="/api/auth/signin"
                                                                className="text-[#D4AF37] hover:underline font-semibold"
                                                            >
                                                                Sign in
                                                            </Link>{" "}
                                                            to rate and review this episode.
                                                        </p>
                                                    )}
                                                </div>
                                                )}

                                                {/* Community Episode Reviews (shown once released) */}
                                                {!isUnreleased && (
                                                <div className="flex flex-col gap-2.5">
                                                    <div className="text-[11px] uppercase tracking-wider font-semibold text-[#A19B8F]">
                                                        Community Reviews ({writtenReviews.length})
                                                    </div>

                                                    {loadingReviews && writtenReviews.length === 0 ? (
                                                        <p className="text-xs text-[#7B776E]">
                                                            Loading reviews...
                                                        </p>
                                                    ) : writtenReviews.length === 0 ? (
                                                        <p className="text-xs text-[#7B776E]">
                                                            No written reviews for this episode yet. Be the first to review it!
                                                        </p>
                                                    ) : (
                                                        writtenReviews.map((rev) => {
                                                            const isMine = Boolean(
                                                                currentUsername &&
                                                                    rev.username === currentUsername
                                                            );
                                                            return (
                                                                <div
                                                                    key={rev.id}
                                                                    className={`rounded-md p-3.5 border ${
                                                                        isMine
                                                                            ? "bg-[#14171F] border-[#D4AF37]/40"
                                                                            : "bg-[#14171F]/70 border-white/10"
                                                                    }`}
                                                                >
                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <Link
                                                                                href={`/profile/${rev.username}`}
                                                                                prefetch={false}
                                                                                className="text-xs sm:text-sm font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors"
                                                                            >
                                                                                {rev.username}
                                                                            </Link>
                                                                            {isMine && (
                                                                                <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                                                                                    Your Review
                                                                                </span>
                                                                            )}
                                                                            {rev.rating !== null && (
                                                                                <span className="text-xs font-semibold text-[#D4AF37]">
                                                                                    ★ {rev.rating} / 5
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-[11px] text-[#7B776E]">
                                                                            {formatAirDate(rev.updatedAt)}
                                                                        </span>
                                                                    </div>
                                                                    <p className="mt-2 text-xs sm:text-sm text-[#D7D2C8] whitespace-pre-line leading-relaxed">
                                                                        {rev.content}
                                                                    </p>
                                                                </div>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
