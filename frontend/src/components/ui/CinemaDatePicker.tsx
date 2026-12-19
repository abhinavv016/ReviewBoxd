"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

interface CinemaDatePickerProps {
    id?: string;
    value: string; // YYYY-MM-DD
    maxDate: string; // YYYY-MM-DD
    onChange: (nextDate: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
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
];

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
    const [y, m, d] = dateStr.split("-").map(Number);
    if (y && m && d) {
        return { year: y, month: m - 1, day: d };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function toDateString(year: number, monthIndex: number, day: number): string {
    return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDisplayDate(dateStr: string, todayStr: string): string {
    const { year, month, day } = parseDateParts(dateStr);
    const formatted = new Date(year, month, day).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
    return dateStr === todayStr ? `Today · ${formatted}` : formatted;
}

function getOffsetDateString(baseDateStr: string, offsetDays: number): string {
    const { year, month, day } = parseDateParts(baseDateStr);
    const d = new Date(year, month, day + offsetDays);
    return toDateString(d.getFullYear(), d.getMonth(), d.getDate());
}

export default function CinemaDatePicker({
    id,
    value,
    maxDate,
    onChange,
}: CinemaDatePickerProps) {
    const [open, setOpen] = useState(false);
    const initialParts = parseDateParts(value || maxDate);
    const [viewYear, setViewYear] = useState(initialParts.year);
    const [viewMonth, setViewMonth] = useState(initialParts.month);
    const [coords, setCoords] = useState<{ top: number; left: number; placeAbove: boolean }>({
        top: 0,
        left: 0,
        placeAbove: true,
    });

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const popoverRef = useRef<HTMLDivElement | null>(null);

    const maxParts = parseDateParts(maxDate);
    const yesterdayStr = useMemo(() => getOffsetDateString(maxDate, -1), [maxDate]);

    const updatePosition = () => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const popoverWidth = 280;
        const estimatedHeight = 330;
        const placeAbove = rect.top > estimatedHeight + 12;
        const top = placeAbove ? rect.top - 8 : rect.bottom + 8;
        const left = Math.max(
            12,
            Math.min(rect.right - popoverWidth, window.innerWidth - popoverWidth - 12)
        );
        setCoords({ top, left, placeAbove });
    };

    useEffect(() => {
        if (!open) return;

        const parts = parseDateParts(value || maxDate);
        setViewYear(parts.year);
        setViewMonth(parts.month);
        updatePosition();

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                triggerRef.current?.contains(target) ||
                popoverRef.current?.contains(target)
            ) {
                return;
            }
            setOpen(false);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };

        const handleReposition = () => updatePosition();

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("resize", handleReposition);
        window.addEventListener("scroll", handleReposition, true);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("resize", handleReposition);
            window.removeEventListener("scroll", handleReposition, true);
        };
    }, [open, value, maxDate]);

    const canGoNextMonth =
        viewYear < maxParts.year ||
        (viewYear === maxParts.year && viewMonth < maxParts.month);

    const goToPrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const goToNextMonth = () => {
        if (!canGoNextMonth) return;
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const calendarCells = useMemo(() => {
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const cells: ({ day: number; dateStr: string } | null)[] = [];

        for (let i = 0; i < firstDayOfWeek; i++) {
            cells.push(null);
        }
        for (let day = 1; day <= daysInMonth; day++) {
            cells.push({ day, dateStr: toDateString(viewYear, viewMonth, day) });
        }
        return cells;
    }, [viewYear, viewMonth]);

    const handlePick = (dateStr: string) => {
        if (dateStr > maxDate) return;
        onChange(dateStr);
        setOpen(false);
    };

    const popover = open ? (
        <div
            ref={popoverRef}
            role="dialog"
            aria-label="Choose watched date"
            onClick={(e) => e.stopPropagation()}
            style={{
                position: "fixed",
                left: coords.left,
                top: coords.top,
                transform: coords.placeAbove ? "translateY(-100%)" : "none",
                width: 280,
            }}
            className="z-[10050] rounded-xl bg-[#11141C]/98 backdrop-blur-md border border-[#D4AF37]/35 shadow-[0_18px_42px_rgba(0,0,0,0.88),0_0_20px_rgba(212,175,55,0.12)] p-3.5 text-[#F5F2EB]"
        >
            {/* Month / Year Header */}
            <div className="flex items-center justify-between gap-2 mb-3">
                <button
                    type="button"
                    onClick={goToPrevMonth}
                    aria-label="Previous month"
                    className="p-1.5 rounded-lg bg-[#1A1E29] border border-white/10 hover:border-[#D4AF37]/50 text-[#D7D2C8] hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                    <ChevronLeft size={15} />
                </button>

                <span className="text-sm font-semibold tracking-wide text-[#F5F2EB]">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                </span>

                <button
                    type="button"
                    onClick={goToNextMonth}
                    disabled={!canGoNextMonth}
                    aria-label="Next month"
                    className="p-1.5 rounded-lg bg-[#1A1E29] border border-white/10 hover:border-[#D4AF37]/50 text-[#D7D2C8] hover:text-[#D4AF37] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-white/10 disabled:hover:text-[#D7D2C8]"
                >
                    <ChevronRight size={15} />
                </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                {WEEKDAYS.map((day) => (
                    <span
                        key={day}
                        className="text-[10px] font-semibold uppercase tracking-wider text-[#7B776E] py-1"
                    >
                        {day}
                    </span>
                ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                    if (!cell) {
                        return <span key={`empty-${idx}`} className="h-8" />;
                    }
                    const isDisabled = cell.dateStr > maxDate;
                    const isSelected = cell.dateStr === value;
                    const isToday = cell.dateStr === maxDate;

                    return (
                        <button
                            key={cell.dateStr}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handlePick(cell.dateStr)}
                            className={`h-8 w-full rounded-lg text-xs font-medium transition-all flex items-center justify-center ${
                                isDisabled
                                    ? "text-[#4D4A43] cursor-not-allowed"
                                    : isSelected
                                        ? "bg-[#D4AF37] text-[#0A0B0F] font-bold shadow-[0_0_12px_rgba(212,175,55,0.35)] cursor-pointer"
                                        : isToday
                                            ? "bg-[#1B1F2A] text-[#D4AF37] ring-1 ring-[#D4AF37]/50 hover:bg-[#D4AF37]/20 cursor-pointer"
                                            : "text-[#D7D2C8] hover:bg-[#1E2330] hover:text-[#D4AF37] cursor-pointer"
                            }`}
                        >
                            {cell.day}
                        </button>
                    );
                })}
            </div>

            {/* Quick Presets */}
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={() => handlePick(yesterdayStr)}
                    className="flex-1 rounded-md bg-[#1A1E29] border border-white/10 hover:border-[#D4AF37]/50 py-1.5 text-xs font-medium text-[#D7D2C8] hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                    Yesterday
                </button>
                <button
                    type="button"
                    onClick={() => handlePick(maxDate)}
                    className="flex-1 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 hover:bg-[#D4AF37] py-1.5 text-xs font-semibold text-[#D4AF37] hover:text-[#0A0B0F] transition-colors cursor-pointer"
                >
                    Today
                </button>
            </div>
        </div>
    ) : null;

    return (
        <>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 bg-[#0E1118] border rounded-lg px-3 py-1.5 text-xs sm:text-sm text-[#F5F2EB] transition-all cursor-pointer ${
                    open
                        ? "border-[#D4AF37] ring-1 ring-[#D4AF37]/40"
                        : "border-white/15 hover:border-[#D4AF37]/60"
                }`}
            >
                <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span className="font-medium whitespace-nowrap">
                    {formatDisplayDate(value, maxDate)}
                </span>
                <ChevronDown
                    size={14}
                    className={`text-[#A19B8F] transition-transform duration-200 ${
                        open ? "rotate-180 text-[#D4AF37]" : ""
                    }`}
                />
            </button>

            {typeof document !== "undefined" && popover ? createPortal(popover, document.body) : null}
        </>
    );
}
