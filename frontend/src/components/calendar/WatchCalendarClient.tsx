"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Film,
    Heart,
    Tv,
} from "lucide-react";
import type {
    WatchCalendarData,
    WatchCalendarEpisodeEntry,
    WatchCalendarMovieEntry,
} from "@/lib/watchCalendar";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
] as const;

function padTwo(n: number): string {
    return String(n).padStart(2, "0");
}

function makeDateKey(year: number, monthIndex: number, day: number): string {
    return `${year}-${padTwo(monthIndex + 1)}-${padTwo(day)}`;
}

function formatReadableDate(dateKey: string): string {
    const parsed = new Date(`${dateKey}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return dateKey;
    return parsed.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}

function parseDateParts(dateKey: string): { year: number; month: number; day: number } {
    const [y, m, d] = dateKey.split("-").map(Number);
    return {
        year: Number.isFinite(y) ? y : new Date().getFullYear(),
        month: Number.isFinite(m) ? m - 1 : new Date().getMonth(),
        day: Number.isFinite(d) ? d : new Date().getDate(),
    };
}

export default function WatchCalendarClient({
    data,
    username,
}: {
    data: WatchCalendarData;
    username: string;
}) {
    const todayParts = parseDateParts(data.todayKey);
    const [viewYear, setViewYear] = useState(todayParts.year);
    const [viewMonth, setViewMonth] = useState(todayParts.month);
    const [selectedDate, setSelectedDate] = useState(data.todayKey);

    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const handleNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const handleGoToday = () => {
        setViewYear(todayParts.year);
        setViewMonth(todayParts.month);
        setSelectedDate(data.todayKey);
    };

    const calendarCells = useMemo(() => {
        const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
        const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

        const cells: ({ day: number; dateKey: string } | null)[] = [];
        for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
        for (let day = 1; day <= daysInMonth; day++) {
            cells.push({
                day,
                dateKey: makeDateKey(viewYear, viewMonth, day),
            });
        }
        return cells;
    }, [viewYear, viewMonth]);

    const monthStats = useMemo(() => {
        const prefix = `${viewYear}-${padTwo(viewMonth + 1)}-`;
        let movies = 0;
        let episodes = 0;
        let days = 0;

        for (const [dateKey, entries] of Object.entries(data.byDate)) {
            if (!dateKey.startsWith(prefix)) continue;
            if (entries.length > 0) days += 1;
            for (const e of entries) {
                if (e.kind === "movie") movies += 1;
                if (e.kind === "episode") episodes += 1;
            }
        }
        return { movies, episodes, days };
    }, [data.byDate, viewYear, viewMonth]);

    const selectedEntries = useMemo(
        () => data.byDate[selectedDate] ?? [],
        [data.byDate, selectedDate]
    );

    const selectedMovies = useMemo(
        () =>
            selectedEntries.filter(
                (e): e is WatchCalendarMovieEntry => e.kind === "movie" || e.kind === "series"
            ),
        [selectedEntries]
    );

    const groupedSelectedEpisodes = useMemo(() => {
        const episodes = selectedEntries.filter(
            (e): e is WatchCalendarEpisodeEntry => e.kind === "episode"
        );
        const groups = new Map<
            string,
            {
                tvId: string;
                seriesName: string;
                posterPath: string | null;
                codes: string[];
            }
        >();

        for (const ep of episodes) {
            let group = groups.get(ep.tvId);
            if (!group) {
                group = {
                    tvId: ep.tvId,
                    seriesName: ep.seriesName,
                    posterPath: ep.posterPath,
                    codes: [],
                };
                groups.set(ep.tvId, group);
            }
            group.codes.push(`S${padTwo(ep.seasonNumber)}E${padTwo(ep.episodeNumber)}`);
        }

        return Array.from(groups.values());
    }, [selectedEntries]);

    return (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-8 sm:pt-12 pb-16 text-[#F5F2EB]">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                <div>
                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                        {username}&apos;s Watch History
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1">
                        Watch Calendar
                    </h1>
                    <p className="text-sm text-[#A19B8F] mt-1.5">
                        Click any date to see the movies and TV episodes you watched that day.
                    </p>
                </div>

                {/* All-Time Summary Pills */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="rounded-lg bg-[#14171F]/90 border border-[#D4AF37]/25 px-3.5 py-2 text-center">
                        <div className="text-sm sm:text-base font-extrabold text-[#D4AF37]">
                            {data.totalMovies}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-[#A19B8F]">
                            Movies
                        </div>
                    </div>
                    <div className="rounded-lg bg-[#14171F]/90 border border-[#10B981]/30 px-3.5 py-2 text-center">
                        <div className="text-sm sm:text-base font-extrabold text-[#34D399]">
                            {data.totalEpisodes}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-[#A19B8F]">
                            Episodes
                        </div>
                    </div>
                    <div className="rounded-lg bg-[#14171F]/90 border border-white/15 px-3.5 py-2 text-center">
                        <div className="text-sm sm:text-base font-extrabold text-[#F5F2EB]">
                            {data.activeDays}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-[#A19B8F]">
                            Active Days
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left: Month Calendar Grid */}
                <div className="lg:col-span-2 rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 p-4 sm:p-5">
                    {/* Month Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handlePrevMonth}
                                aria-label="Previous month"
                                className="w-8 h-8 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#D4AF37]/60 flex items-center justify-center text-[#F5F2EB] hover:text-[#D4AF37] transition-colors cursor-pointer"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <h2 className="text-base sm:text-xl font-bold min-w-[160px] text-center">
                                {MONTH_NAMES[viewMonth]} {viewYear}
                            </h2>
                            <button
                                type="button"
                                onClick={handleNextMonth}
                                aria-label="Next month"
                                className="w-8 h-8 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#D4AF37]/60 flex items-center justify-center text-[#F5F2EB] hover:text-[#D4AF37] transition-colors cursor-pointer"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                            <span className="text-[#A19B8F] hidden sm:inline">
                                This month:{" "}
                                <strong className="text-[#D4AF37]">{monthStats.movies}M</strong>
                                {" · "}
                                <strong className="text-[#34D399]">{monthStats.episodes}E</strong>
                                {" · "}
                                <strong className="text-[#F5F2EB]">{monthStats.days}d</strong>
                            </span>
                            <button
                                type="button"
                                onClick={handleGoToday}
                                className="px-3 py-1.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0B0F] font-semibold transition-colors cursor-pointer"
                            >
                                Today
                            </button>
                        </div>
                    </div>

                    {/* Weekday Header */}
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-1.5">
                        {WEEKDAYS.map((wd) => (
                            <div
                                key={wd}
                                className="text-center text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-[#7B776E] py-1"
                            >
                                {wd}
                            </div>
                        ))}
                    </div>

                    {/* Day Cells */}
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                        {calendarCells.map((cell, idx) => {
                            if (!cell) {
                                return <div key={`empty-${idx}`} className="aspect-square" />;
                            }

                            const entries = data.byDate[cell.dateKey] ?? [];
                            const movieCount = entries.filter((e) => e.kind === "movie").length;
                            const epCount = entries.filter((e) => e.kind === "episode").length;
                            const seriesCount = entries.filter((e) => e.kind === "series").length;
                            const totalCount = entries.length;
                            const isSelected = selectedDate === cell.dateKey;
                            const isToday = data.todayKey === cell.dateKey;

                            const intensityBg =
                                totalCount >= 6
                                    ? "bg-[#D4AF37]/20"
                                    : totalCount >= 3
                                      ? "bg-[#10B981]/15"
                                      : totalCount >= 1
                                        ? "bg-[#1B1F2A]"
                                        : "bg-[#0E1118]/70";

                            return (
                                <button
                                    key={cell.dateKey}
                                    type="button"
                                    onClick={() => setSelectedDate(cell.dateKey)}
                                    className={`aspect-square rounded-lg border p-1 sm:p-1.5 flex flex-col justify-between items-start transition-all cursor-pointer ${intensityBg} ${
                                        isSelected
                                            ? "border-[#D4AF37] ring-1 ring-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.2)]"
                                            : isToday
                                              ? "border-[#D4AF37]/55"
                                              : "border-white/5 hover:border-[#D4AF37]/40"
                                    }`}
                                >
                                    <span
                                        className={`text-[11px] sm:text-xs font-semibold leading-none ${
                                            isSelected || isToday
                                                ? "text-[#D4AF37]"
                                                : totalCount > 0
                                                  ? "text-[#F5F2EB]"
                                                  : "text-[#7B776E]"
                                        }`}
                                    >
                                        {cell.day}
                                    </span>

                                    {totalCount > 0 && (
                                        <div className="flex flex-wrap gap-1 w-full">
                                            {(movieCount > 0 || seriesCount > 0) && (
                                                <span className="inline-flex items-center justify-center rounded bg-[#D4AF37]/20 border border-[#D4AF37]/40 px-1 text-[9px] font-bold text-[#D4AF37] leading-tight">
                                                    {movieCount + seriesCount}M
                                                </span>
                                            )}
                                            {epCount > 0 && (
                                                <span className="inline-flex items-center justify-center rounded bg-[#10B981]/20 border border-[#10B981]/40 px-1 text-[9px] font-bold text-[#34D399] leading-tight">
                                                    {epCount}E
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div className="mt-4 pt-3 border-t border-white/5 flex flex-wrap items-center gap-4 text-[11px] text-[#A19B8F]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="rounded bg-[#D4AF37]/20 border border-[#D4AF37]/40 px-1.5 py-0.5 text-[9px] font-bold text-[#D4AF37]">
                                M
                            </span>
                            Movies / Full Series
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="rounded bg-[#10B981]/20 border border-[#10B981]/40 px-1.5 py-0.5 text-[9px] font-bold text-[#34D399]">
                                E
                            </span>
                            TV Episodes
                        </span>
                    </div>
                </div>

                {/* Right: Selected Day Details */}
                <aside className="rounded-xl bg-[#14171F]/90 border border-[#D4AF37]/20 p-4 sm:p-5 flex flex-col gap-4">
                    <div className="flex items-start gap-2.5 pb-3 border-b border-[#D4AF37]/15">
                        <CalendarIcon size={18} className="text-[#D4AF37] shrink-0 mt-0.5" />
                        <div>
                            <h3 className="text-sm sm:text-base font-bold text-[#F5F2EB]">
                                {formatReadableDate(selectedDate)}
                            </h3>
                            <p className="text-xs text-[#A19B8F] mt-0.5">
                                {selectedEntries.length === 0
                                    ? "Nothing logged on this day"
                                    : `${selectedMovies.length} title${selectedMovies.length === 1 ? "" : "s"} · ${groupedSelectedEpisodes.reduce((sum, g) => sum + g.codes.length, 0)} episode${groupedSelectedEpisodes.reduce((sum, g) => sum + g.codes.length, 0) === 1 ? "" : "s"}`}
                            </p>
                        </div>
                    </div>

                    {selectedEntries.length === 0 ? (
                        <div className="py-10 text-center text-xs sm:text-sm text-[#7B776E]">
                            No movies or episodes watched on this date.
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4 max-h-[540px] overflow-y-auto pr-1">
                            {/* Movies & Full Series */}
                            {selectedMovies.length > 0 && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                                        Movies &amp; Series
                                    </span>
                                    {selectedMovies.map((item) => (
                                        <Link
                                            key={`${item.kind}-${item.id}`}
                                            href={`/content/${item.kind === "series" ? "tv" : "movie"}/${item.id}`}
                                            prefetch={false}
                                            className="group flex items-center gap-3 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#D4AF37]/50 p-2.5 transition-colors"
                                        >
                                            <div className="relative w-11 aspect-[2/3] shrink-0 rounded overflow-hidden bg-[#1B1F2A] flex items-center justify-center">
                                                {item.posterPath ? (
                                                    <Image
                                                        src={item.posterPath}
                                                        alt={item.title}
                                                        fill
                                                        unoptimized
                                                        sizes="44px"
                                                        placeholder="blur"
                                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                                        className="object-cover"
                                                    />
                                                ) : item.kind === "series" ? (
                                                    <Tv size={16} className="text-[#D4AF37]/45" />
                                                ) : (
                                                    <Film size={16} className="text-[#D4AF37]/45" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs sm:text-sm font-bold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors truncate">
                                                    {item.title}
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-1">
                                                    <span className="rounded bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#D4AF37]">
                                                        {item.kind === "series" ? "Series" : "Movie"}
                                                    </span>
                                                    {item.liked && (
                                                        <Heart
                                                            size={11}
                                                            className="fill-[#E11D48] text-[#E11D48]"
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {/* Episodes grouped by series */}
                            {groupedSelectedEpisodes.length > 0 && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                                        Episodes Watched
                                    </span>
                                    {groupedSelectedEpisodes.map((group) => (
                                        <Link
                                            key={group.tvId}
                                            href={`/content/tv/${group.tvId}`}
                                            prefetch={false}
                                            className="group flex items-start gap-3 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#10B981]/50 p-2.5 transition-colors"
                                        >
                                            <div className="relative w-11 aspect-[2/3] shrink-0 rounded overflow-hidden bg-[#1B1F2A] flex items-center justify-center">
                                                {group.posterPath ? (
                                                    <Image
                                                        src={group.posterPath}
                                                        alt={group.seriesName}
                                                        fill
                                                        unoptimized
                                                        sizes="44px"
                                                        placeholder="blur"
                                                        blurDataURL={POSTER_BLUR_DATA_URL}
                                                        className="object-cover"
                                                    />
                                                ) : (
                                                    <Tv size={16} className="text-[#34D399]/50" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs sm:text-sm font-bold text-[#F5F2EB] group-hover:text-[#34D399] transition-colors truncate">
                                                    {group.seriesName}
                                                </div>
                                                <div className="flex flex-wrap gap-1 mt-1.5">
                                                    {group.codes.slice(0, 12).map((code) => (
                                                        <span
                                                            key={code}
                                                            className="rounded bg-[#10B981]/15 border border-[#10B981]/35 px-1.5 py-0.5 text-[10px] font-semibold text-[#34D399]"
                                                        >
                                                            {code}
                                                        </span>
                                                    ))}
                                                    {group.codes.length > 12 && (
                                                        <span className="text-[10px] text-[#7B776E] self-center">
                                                            +{group.codes.length - 12} more
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}
