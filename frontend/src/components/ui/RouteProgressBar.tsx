"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function RouteProgressBar() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [progress, setProgress] = useState(0);
    const [visible, setVisible] = useState(false);

    const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isNavigatingRef = useRef(false);

    const clearTimers = () => {
        if (trickleRef.current) {
            clearInterval(trickleRef.current);
            trickleRef.current = null;
        }
        if (hideRef.current) {
            clearTimeout(hideRef.current);
            hideRef.current = null;
        }
        if (safetyRef.current) {
            clearTimeout(safetyRef.current);
            safetyRef.current = null;
        }
    };

    const completeProgress = () => {
        if (!isNavigatingRef.current) return;
        isNavigatingRef.current = false;
        clearTimers();
        setProgress(100);
        hideRef.current = setTimeout(() => {
            setVisible(false);
            setProgress(0);
        }, 220);
    };

    const startProgress = () => {
        clearTimers();
        isNavigatingRef.current = true;
        setVisible(true);
        setProgress(22);

        trickleRef.current = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 88) return prev;
                const step = prev < 50 ? 9 : prev < 75 ? 4 : 1.5;
                return Math.min(88, prev + step);
            });
        }, 140);

        safetyRef.current = setTimeout(() => {
            completeProgress();
        }, 8000);
    };

    useEffect(() => {
        completeProgress();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname, searchParams]);

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                return;
            }
            const anchor = (e.target as HTMLElement | null)?.closest("a");
            if (!anchor) return;
            if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

            const rawHref = anchor.getAttribute("href");
            if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
                return;
            }

            try {
                const targetUrl = new URL(anchor.href, window.location.href);
                if (targetUrl.origin !== window.location.origin) return;
                if (
                    targetUrl.pathname === window.location.pathname &&
                    targetUrl.search === window.location.search
                ) {
                    return;
                }
                startProgress();
            } catch {
                // ignore malformed URLs
            }
        };

        const handlePopState = () => {
            startProgress();
        };

        document.addEventListener("click", handleClick, true);
        window.addEventListener("popstate", handlePopState);
        return () => {
            document.removeEventListener("click", handleClick, true);
            window.removeEventListener("popstate", handlePopState);
            clearTimers();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!visible) return null;

    return (
        <div
            aria-hidden="true"
            className="fixed top-0 left-0 right-0 z-[100] h-[2px] pointer-events-none"
        >
            <div
                className="relative h-full bg-gradient-to-r from-[#B8922A] via-[#D4AF37] to-[#F5E6A8] shadow-[0_0_14px_rgba(212,175,55,0.85)] transition-[width,opacity] duration-200 ease-out"
                style={{
                    width: `${progress}%`,
                    opacity: progress === 100 ? 0 : 1,
                }}
            >
                <span className="absolute right-0 top-1/2 -translate-y-1/2 w-6 h-1.5 rounded-full bg-[#F5E6A8] blur-[3px] opacity-90" />
            </div>
        </div>
    );
}
