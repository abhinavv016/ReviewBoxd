"use client";

import { useEffect, useRef, useState } from "react";
import {
    Check,
    CloudRain,
    Flower2,
    Ghost,
    Leaf,
    Palette,
    Snowflake,
} from "lucide-react";
import {
    SITE_THEMES,
    applyAndReloadSiteTheme,
    readStoredSiteTheme,
    type SiteTheme,
} from "@/lib/siteTheme";
import { FooterWinterSnow } from "@/components/theme/WinterEffects";

function ThemeIcon({ theme, size = 13 }: { theme: SiteTheme; size?: number }) {
    switch (theme) {
        case "winter":
            return <Snowflake size={size} className="text-[#38BDF8]" />;
        case "autumn":
            return <Leaf size={size} className="text-[#F97316]" />;
        case "sakura":
            return <Flower2 size={size} className="text-[#F472B6]" />;
        case "halloween":
            return <Ghost size={size} className="text-[#A855F7]" />;
        case "monsoon":
            return <CloudRain size={size} className="text-[#2DD4BF]" />;
        case "default":
        default:
            return <Palette size={size} className="text-[#D4AF37]" />;
    }
}

const FOOTER_THEME_CLASSES: Record<SiteTheme, string> = {
    default:
        "bg-[#0E1118]/95 border-t border-[#D4AF37]/25 shadow-[0_-4px_24px_rgba(0,0,0,0.65)]",
    winter:
        "bg-[#0B1220]/95 border-t border-sky-200/35 shadow-[0_-6px_28px_rgba(14,165,233,0.16)]",
    autumn:
        "bg-[#160E09]/95 border-t border-orange-400/30 shadow-[0_-6px_28px_rgba(249,115,22,0.14)]",
    sakura:
        "bg-[#160D17]/95 border-t border-pink-300/30 shadow-[0_-6px_28px_rgba(244,114,182,0.14)]",
    halloween:
        "bg-[#120A1D]/95 border-t border-purple-400/35 shadow-[0_-6px_28px_rgba(168,85,247,0.18)]",
    monsoon:
        "bg-[#091219]/95 border-t border-teal-300/30 shadow-[0_-6px_28px_rgba(45,212,191,0.14)]",
};

export default function Footer() {
    const [open, setOpen] = useState(false);
    const [activeTheme, setActiveTheme] = useState<SiteTheme>("default");
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setActiveTheme(readStoredSiteTheme());
    }, []);

    useEffect(() => {
        if (!open) return;
        const handleOutsideClick = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, [open]);

    const handleSelectTheme = (next: SiteTheme) => {
        setOpen(false);
        if (next === activeTheme) return;
        applyAndReloadSiteTheme(next);
    };

    const currentMeta = SITE_THEMES.find((t) => t.id === activeTheme) || SITE_THEMES[0];

    return (
        <footer
            className={`relative z-40 w-full mt-auto backdrop-blur-md text-[#F5F2EB] py-3 sm:py-4 px-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 ${FOOTER_THEME_CLASSES[activeTheme]}`}
        >
            {activeTheme !== "default" && <FooterWinterSnow theme={activeTheme} />}

            <span className="hidden sm:inline text-[11px] tracking-widest uppercase text-[#A19B8F]">
                Movies · Series · Anime
            </span>

            <span className="text-sm sm:text-xl font-bold tracking-wide font-serif text-[#D4AF37]">
                🎬 Reviewboxd
            </span>

            <div className="flex items-center gap-3 sm:gap-4">
                {/* Themes Switcher */}
                <div className="relative" ref={menuRef}>
                    <button
                        type="button"
                        onClick={() => setOpen((prev) => !prev)}
                        aria-expanded={open}
                        aria-haspopup="menu"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#14171F] border border-[#D4AF37]/30 hover:border-[#D4AF37] px-3 py-1 text-[11px] font-medium text-[#F5F2EB] hover:text-[#D4AF37] transition-colors cursor-pointer"
                    >
                        <ThemeIcon theme={activeTheme} size={12} />
                        <span>{activeTheme === "default" ? "Themes" : currentMeta.label}</span>
                    </button>

                    {open && (
                        <div
                            role="menu"
                            className="absolute right-0 bottom-full mb-2 w-60 rounded-xl bg-[#14171F]/98 backdrop-blur-xl border border-[#D4AF37]/30 shadow-2xl overflow-hidden z-50 p-1.5 flex flex-col gap-0.5"
                        >
                            <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#7B776E]">
                                Choose Theme
                            </div>

                            {SITE_THEMES.map((option) => {
                                const isActive = activeTheme === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="menuitem"
                                        onClick={() => handleSelectTheme(option.id)}
                                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-white/10 font-semibold"
                                                : "text-[#F5F2EB] hover:bg-white/5"
                                        }`}
                                        style={isActive ? { color: option.accentColor } : undefined}
                                    >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <ThemeIcon theme={option.id} size={14} />
                                            <span className="flex flex-col min-w-0">
                                                <span className="text-xs leading-tight">
                                                    {option.label}
                                                </span>
                                                <span className="text-[10px] font-normal text-[#A19B8F] truncate">
                                                    {option.subtitle}
                                                </span>
                                            </span>
                                        </span>
                                        {isActive && <Check size={13} className="shrink-0" />}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <span className="text-[9px] sm:text-[11px] tracking-wider text-[#A19B8F]">
                    © 2025 Reviewboxd
                </span>
            </div>
        </footer>
    );
}
