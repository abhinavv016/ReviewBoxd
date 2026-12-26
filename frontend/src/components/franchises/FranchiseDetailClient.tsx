"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
    ArrowLeft,
    Calendar,
    Check,
    Eye,
    Film,
    ListOrdered,
    Star,
    Tv,
} from "lucide-react";
import type {
    FranchiseDetailData,
    HydratedFranchiseItem,
} from "@/lib/franchiseData";
import { POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

type OrderMode = "release" | "watch";
type StatusFilter = "all" | "movie" | "tv" | "watched" | "unwatched";

export default function FranchiseDetailClient({
    franchise,
}: {
    franchise: FranchiseDetailData;
}) {
    const { data: session } = useSession();
    const [orderMode, setOrderMode] = useState<OrderMode>("watch");
    const [filter, setFilter] = useState<StatusFilter>("all");
    const [items, setItems] = useState<HydratedFranchiseItem[]>(franchise.items);
    const [busyId, setBusyId] = useState<number | null>(null);

    const watchedCount = useMemo(
        () => items.filter((i) => i.watched).length,
        [items]
    );
    const progressPct =
        items.length > 0 ? Math.round((watchedCount / items.length) * 100) : 0;
    const isComplete = items.length > 0 && watchedCount === items.length;

    const orderedAndFiltered = useMemo(() => {
        const sorted = [...items].sort((a, b) => {
            if (orderMode === "watch") {
                return a.watchOrder - b.watchOrder;
            }
            const dateA = a.releaseDate || `${a.year}-01-01`;
            const dateB = b.releaseDate || `${b.year}-01-01`;
            if (dateA !== dateB) return dateA.localeCompare(dateB);
            return a.releaseOrder - b.releaseOrder;
        });

        return sorted.filter((item) => {
            switch (filter) {
                case "movie":
                    return item.mediaType === "movie";
                case "tv":
                    return item.mediaType === "tv";
                case "watched":
                    return item.watched;
                case "unwatched":
                    return !item.watched;
                default:
                    return true;
            }
        });
    }, [items, orderMode, filter]);

    const counts = useMemo(
        () => ({
            all: items.length,
            movie: items.filter((i) => i.mediaType === "movie").length,
            tv: items.filter((i) => i.mediaType === "tv").length,
            watched: watchedCount,
            unwatched: items.length - watchedCount,
        }),
        [items, watchedCount]
    );

    const handleToggleWatched = async (item: HydratedFranchiseItem) => {
        if (!session) {
            alert("Please sign in to track your franchise progress.");
            return;
        }
        if (busyId !== null) return;

        const prevWatched = item.watched;
        setItems((prev) =>
            prev.map((x) => (x.id === item.id ? { ...x, watched: !prevWatched } : x))
        );
        setBusyId(item.id);

        try {
            const res = await fetch("/api/watchedMovie", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: String(item.id),
                    title: item.title,
                    poster_path: item.posterPath,
                    media_type: item.mediaType,
                    release_date: item.releaseDate || String(item.year),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.error || "Failed to update watched status");
            }
            const nextWatched = typeof data.watched === "boolean" ? data.watched : !data.removed;
            setItems((prev) =>
                prev.map((x) => (x.id === item.id ? { ...x, watched: nextWatched } : x))
            );
        } catch {
            setItems((prev) =>
                prev.map((x) => (x.id === item.id ? { ...x, watched: prevWatched } : x))
            );
        } finally {
            setBusyId(null);
        }
    };

    const filterOptions: { id: StatusFilter; label: string; count: number }[] = [
        { id: "all", label: "All", count: counts.all },
        ...(counts.movie > 0
            ? [{ id: "movie" as const, label: "Movies", count: counts.movie }]
            : []),
        ...(counts.tv > 0
            ? [{ id: "tv" as const, label: "Series", count: counts.tv }]
            : []),
        ...(session
            ? [
                  { id: "watched" as const, label: "Watched", count: counts.watched },
                  { id: "unwatched" as const, label: "Unwatched", count: counts.unwatched },
              ]
            : []),
    ];

    return (
        <div className="relative w-full min-h-screen bg-[#0A0B0F] text-[#F5F2EB] overflow-x-clip pb-16">
            {/* Hero Backdrop */}
            {franchise.coverBackdrop && (
                <div className="absolute inset-0 z-0 h-[320px] sm:h-[380px] overflow-hidden">
                    <Image
                        src={franchise.coverBackdrop}
                        alt=""
                        fill
                        unoptimized
                        priority
                        sizes="100vw"
                        className="object-cover object-center opacity-35"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-[#0A0B0F]/70 to-[#0A0B0F]/45" />
                </div>
            )}

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
                <Link
                    href="/franchises"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors mb-5"
                >
                    <ArrowLeft size={15} />
                    <span>All Franchises</span>
                </Link>

                {/* Header */}
                <div className="rounded-xl bg-[#14171F]/85 backdrop-blur-md border border-[#D4AF37]/25 p-5 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                            {franchise.category}
                        </span>
                        <span className="text-xs text-[#A19B8F]">
                            {counts.movie > 0 ? `${counts.movie} Movies` : ""}
                            {counts.movie > 0 && counts.tv > 0 ? " · " : ""}
                            {counts.tv > 0 ? `${counts.tv} Series` : ""}
                        </span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                        {franchise.name}
                    </h1>
                    <p className="text-sm text-[#A19B8F] mt-1.5 max-w-2xl">
                        {franchise.tagline}
                    </p>

                    {/* Progress Bar */}
                    <div className="mt-5">
                        <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                            <span className="font-semibold text-[#F5F2EB]">
                                {session
                                    ? `${watchedCount} of ${items.length} completed`
                                    : "Sign in to track your progress"}
                            </span>
                            {session && (
                                <span
                                    className={`font-bold ${
                                        isComplete ? "text-[#34D399]" : "text-[#D4AF37]"
                                    }`}
                                >
                                    {progressPct}%
                                </span>
                            )}
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    isComplete
                                        ? "bg-gradient-to-r from-[#10B981] to-[#34D399]"
                                        : "bg-gradient-to-r from-[#B8922A] to-[#D4AF37]"
                                }`}
                                style={{ width: `${session ? progressPct : 0}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Controls: Order Toggle & Filters */}
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Release vs Watch Order Toggle */}
                    <div className="inline-flex items-center rounded-lg bg-[#14171F] border border-[#D4AF37]/25 p-1 self-start">
                        <button
                            type="button"
                            onClick={() => setOrderMode("watch")}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                orderMode === "watch"
                                    ? "bg-[#D4AF37] text-[#0A0B0F]"
                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                            }`}
                        >
                            <ListOrdered size={14} />
                            <span>Watch Order</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setOrderMode("release")}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                orderMode === "release"
                                    ? "bg-[#D4AF37] text-[#0A0B0F]"
                                    : "text-[#A19B8F] hover:text-[#F5F2EB]"
                            }`}
                        >
                            <Calendar size={14} />
                            <span>Release Order</span>
                        </button>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                        {filterOptions.map((opt) => {
                            const active = filter === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setFilter(opt.id)}
                                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                        active
                                            ? "bg-[#D4AF37]/20 text-[#D4AF37] border-[#D4AF37]/60"
                                            : "bg-[#14171F]/80 text-[#A19B8F] border-white/10 hover:border-[#D4AF37]/40 hover:text-[#F5F2EB]"
                                    }`}
                                >
                                    {opt.label}
                                    <span className="ml-1 text-[10px] opacity-75">
                                        {opt.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Items List */}
                <div className="mt-5 flex flex-col gap-3">
                    {orderedAndFiltered.length === 0 ? (
                        <div className="py-12 text-center text-sm text-[#7B776E]">
                            No titles match the selected filter.
                        </div>
                    ) : (
                        orderedAndFiltered.map((item, idx) => {
                            const orderNumber =
                                orderMode === "watch" ? item.watchOrder : idx + 1;
                            const displayYear = item.releaseDate?.slice(0, 4) || String(item.year);
                            const isTv = item.mediaType === "tv";
                            const isBusy = busyId === item.id;

                            return (
                                <div
                                    key={`${item.mediaType}-${item.id}`}
                                    className={`rounded-xl border p-3 sm:p-4 flex gap-3.5 sm:gap-4 items-start transition-colors ${
                                        item.watched
                                            ? "bg-[#14171F]/90 border-[#10B981]/35 hover:border-[#10B981]/60"
                                            : "bg-[#14171F]/80 border-white/10 hover:border-[#D4AF37]/35"
                                    }`}
                                >
                                    {/* Sequence Badge */}
                                    <div
                                        className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full flex items-center justify-center text-xs sm:text-sm font-extrabold border mt-1 ${
                                            item.watched
                                                ? "bg-[#10B981]/15 border-[#10B981]/50 text-[#34D399]"
                                                : "bg-[#0E1118] border-[#D4AF37]/35 text-[#D4AF37]"
                                        }`}
                                    >
                                        {orderNumber}
                                    </div>

                                    {/* Poster */}
                                    <Link
                                        href={`/content/${item.mediaType}/${item.id}`}
                                        prefetch={false}
                                        className="relative w-16 sm:w-20 aspect-[2/3] shrink-0 rounded-md overflow-hidden border border-white/10 hover:border-[#D4AF37]/60 bg-[#1B1F2A] transition-colors flex items-center justify-center"
                                    >
                                        {item.posterPath ? (
                                            <Image
                                                src={item.posterPath}
                                                alt={item.title}
                                                fill
                                                unoptimized
                                                sizes="80px"
                                                placeholder="blur"
                                                blurDataURL={POSTER_BLUR_DATA_URL}
                                                className="object-cover"
                                            />
                                        ) : isTv ? (
                                            <Tv className="w-6 h-6 text-[#D4AF37]/40" />
                                        ) : (
                                            <Film className="w-6 h-6 text-[#D4AF37]/40" />
                                        )}
                                    </Link>

                                    {/* Details */}
                                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <Link
                                                href={`/content/${item.mediaType}/${item.id}`}
                                                prefetch={false}
                                                className="text-sm sm:text-lg font-bold text-[#F5F2EB] hover:text-[#D4AF37] transition-colors leading-snug"
                                            >
                                                {item.title}{" "}
                                                <span className="text-xs sm:text-sm font-normal text-[#A19B8F]">
                                                    ({displayYear})
                                                </span>
                                            </Link>

                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => void handleToggleWatched(item)}
                                                aria-pressed={item.watched}
                                                className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                                                    item.watched
                                                        ? "bg-[#10B981] text-[#0A0B0F] border-[#10B981] hover:bg-[#059669]"
                                                        : "bg-[#0E1118] text-[#A19B8F] border-white/15 hover:border-[#10B981]/60 hover:text-[#34D399]"
                                                }`}
                                            >
                                                {item.watched ? (
                                                    <Check size={13} strokeWidth={3} />
                                                ) : (
                                                    <Eye size={13} />
                                                )}
                                                <span>
                                                    {isBusy
                                                        ? "..."
                                                        : item.watched
                                                          ? "Watched"
                                                          : "Mark Watched"}
                                                </span>
                                            </button>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-[#A19B8F]">
                                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide bg-white/5 border border-white/10">
                                                {isTv ? <Tv size={10} /> : <Film size={10} />}
                                                {isTv ? "TV Series" : "Movie"}
                                            </span>
                                            {item.voteAverage > 0 && (
                                                <span className="inline-flex items-center gap-1 text-[#D4AF37] font-semibold">
                                                    <Star size={11} className="fill-[#D4AF37]" />
                                                    {item.voteAverage.toFixed(1)}
                                                </span>
                                            )}
                                            {item.note && (
                                                <span className="rounded bg-[#D4AF37]/12 border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                                                    {item.note}
                                                </span>
                                            )}
                                        </div>

                                        {item.overview && (
                                            <p className="text-xs sm:text-sm text-[#A19B8F] line-clamp-2 leading-relaxed mt-0.5">
                                                {item.overview}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
