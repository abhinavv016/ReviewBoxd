"use client";

import { useEffect, useRef, useState } from "react";
import {
    SITE_THEME_SCROLL_TOP_KEY,
    readStoredSiteTheme,
    type SiteTheme,
} from "@/lib/siteTheme";

export function useSiteTheme(): SiteTheme {
    const [theme, setTheme] = useState<SiteTheme>("default");

    useEffect(() => {
        const stored = readStoredSiteTheme();
        setTheme(stored);
        if (stored !== "default") {
            document.documentElement.dataset.rbTheme = stored;
        } else {
            delete document.documentElement.dataset.rbTheme;
        }

        try {
            if (window.sessionStorage.getItem(SITE_THEME_SCROLL_TOP_KEY) === "1") {
                window.sessionStorage.removeItem(SITE_THEME_SCROLL_TOP_KEY);
                window.scrollTo({ top: 0, left: 0, behavior: "auto" });
            }
        } catch {
            // Ignore
        }
    }, []);

    return theme;
}

interface Particle {
    x: number;
    y: number;
    size: number;
    speedY: number;
    speedX: number;
    swayAmp: number;
    swayFreq: number;
    phase: number;
    opacity: number;
    depth: 0 | 1 | 2;
    rotation: number;
    spin: number;
    variant: number;
    color: string;
}

const AUTUMN_COLORS = ["#F97316", "#EA580C", "#F59E0B", "#DC2626", "#D97706", "#B45309"];
const SAKURA_COLORS = ["#FBCFE8", "#F9A8D4", "#F472B6", "#FCE7F3"];
const HALLOWEEN_COLORS = ["#FB923C", "#F97316", "#EF4444", "#C084FC", "#84CC16"];

function pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function createParticle(
    theme: Exclude<SiteTheme, "default">,
    width: number,
    height: number,
    randomY: boolean
): Particle {
    const dRoll = Math.random();
    const depth: 0 | 1 | 2 = dRoll < 0.45 ? 0 : dRoll < 0.85 ? 1 : 2;

    if (theme === "winter") {
        const variant = depth === 2 && Math.random() < 0.28 ? 3 : Math.random() < 0.14 ? 2 : Math.random() < 0.56 ? 1 : 0;
        const size =
            variant === 3
                ? 5.5 + Math.random() * 3.5
                : variant === 2
                  ? 3.2 + Math.random() * 2.8
                  : depth === 0
                    ? 1.1 + Math.random() * 1.1
                    : depth === 1
                      ? 1.9 + Math.random() * 1.8
                      : 3.0 + Math.random() * 2.2;
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -16 - Math.random() * 40,
            size,
            speedY: (depth === 0 ? 0.28 : depth === 1 ? 0.65 : 1.05) + Math.random() * 0.45,
            speedX: (Math.random() - 0.5) * 0.25,
            swayAmp: (depth === 0 ? 0.18 : depth === 1 ? 0.42 : 0.72) + Math.random() * 0.25,
            swayFreq: 0.007 + Math.random() * 0.013,
            phase: Math.random() * Math.PI * 2,
            opacity: depth === 0 ? 0.22 + Math.random() * 0.24 : depth === 1 ? 0.42 + Math.random() * 0.36 : 0.62 + Math.random() * 0.3,
            depth,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.012,
            variant,
            color: "#F0F8FF",
        };
    }

    if (theme === "autumn") {
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -20 - Math.random() * 40,
            size: depth === 0 ? 4.5 + Math.random() * 2 : depth === 1 ? 6.5 + Math.random() * 3 : 9 + Math.random() * 3.5,
            speedY: (depth === 0 ? 0.45 : depth === 1 ? 0.85 : 1.25) + Math.random() * 0.4,
            speedX: 0.2 + Math.random() * 0.35,
            swayAmp: 0.8 + Math.random() * 1.1,
            swayFreq: 0.014 + Math.random() * 0.014,
            phase: Math.random() * Math.PI * 2,
            opacity: depth === 0 ? 0.35 + Math.random() * 0.2 : depth === 1 ? 0.55 + Math.random() * 0.25 : 0.75 + Math.random() * 0.2,
            depth,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.035,
            variant: Math.floor(Math.random() * 2),
            color: pick(AUTUMN_COLORS),
        };
    }

    if (theme === "sakura") {
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -18 - Math.random() * 40,
            size: depth === 0 ? 3.5 + Math.random() * 1.8 : depth === 1 ? 5.2 + Math.random() * 2.4 : 7.5 + Math.random() * 2.8,
            speedY: (depth === 0 ? 0.35 : depth === 1 ? 0.7 : 1.05) + Math.random() * 0.35,
            speedX: 0.35 + Math.random() * 0.45,
            swayAmp: 0.7 + Math.random() * 0.9,
            swayFreq: 0.013 + Math.random() * 0.012,
            phase: Math.random() * Math.PI * 2,
            opacity: depth === 0 ? 0.35 + Math.random() * 0.2 : depth === 1 ? 0.55 + Math.random() * 0.25 : 0.78 + Math.random() * 0.2,
            depth,
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.03,
            variant: 0,
            color: pick(SAKURA_COLORS),
        };
    }

    if (theme === "halloween") {
        // 0 = rising ember, 1 = glowing ghostly mist orb, 2 = flapping bat silhouette
        const roll = Math.random();
        const variant = roll < 0.14 ? 2 : roll < 0.34 ? 1 : 0;
        if (variant === 2) {
            return {
                x: Math.random() < 0.5 ? -30 : width + 30,
                y: 40 + Math.random() * (height * 0.55),
                size: 8 + Math.random() * 8,
                speedY: (Math.random() - 0.5) * 0.5,
                speedX: (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
                swayAmp: 0.9 + Math.random() * 0.8,
                swayFreq: 0.03 + Math.random() * 0.02,
                phase: Math.random() * Math.PI * 2,
                opacity: 0.45 + Math.random() * 0.35,
                depth,
                rotation: 0,
                spin: 0,
                variant: 2,
                color: "#09040D",
            };
        }
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : height + 16 + Math.random() * 30,
            size: variant === 1 ? 3.5 + Math.random() * 4.5 : 1.8 + Math.random() * 2.8,
            speedY: -(variant === 1 ? 0.25 + Math.random() * 0.4 : 0.45 + Math.random() * 0.95),
            speedX: (Math.random() - 0.5) * 0.4,
            swayAmp: 0.45 + Math.random() * 0.75,
            swayFreq: 0.01 + Math.random() * 0.016,
            phase: Math.random() * Math.PI * 2,
            opacity: variant === 1 ? 0.18 + Math.random() * 0.22 : 0.45 + Math.random() * 0.5,
            depth,
            rotation: 0,
            spin: 0,
            variant,
            color: pick(HALLOWEEN_COLORS),
        };
    }

    // Monsoon: crisp slanted night rain streaks
    return {
        x: Math.random() * (width + 200),
        y: randomY ? Math.random() * height : -40 - Math.random() * 120,
        size: depth === 0 ? 10 + Math.random() * 8 : depth === 1 ? 16 + Math.random() * 10 : 24 + Math.random() * 14,
        speedY: depth === 0 ? 8 + Math.random() * 4 : depth === 1 ? 13 + Math.random() * 5 : 18 + Math.random() * 6,
        speedX: depth === 0 ? -1.8 : depth === 1 ? -2.8 : -3.8,
        swayAmp: 0,
        swayFreq: 0,
        phase: 0,
        opacity: depth === 0 ? 0.12 + Math.random() * 0.1 : depth === 1 ? 0.2 + Math.random() * 0.14 : 0.3 + Math.random() * 0.18,
        depth,
        rotation: 0,
        spin: 0,
        variant: 0,
        color: "#BAE6FD",
    };
}

function drawCrystalFlake(ctx: CanvasRenderingContext2D, r: number) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.moveTo(0, 0);
        ctx.lineTo(cos * r, sin * r);
        const bx = cos * (r * 0.58);
        const by = sin * (r * 0.58);
        const bLen = r * 0.28;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle + 0.65) * bLen, by + Math.sin(angle + 0.65) * bLen);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle - 0.65) * bLen, by + Math.sin(angle - 0.65) * bLen);
    }
    ctx.stroke();
}

function drawAutumnLeaf(ctx: CanvasRenderingContext2D, r: number, variant = 0) {
    if (variant === 1) {
        // Stylized 5-point maple leaf
        ctx.beginPath();
        ctx.moveTo(0, r * 0.9);
        ctx.lineTo(-r * 0.25, r * 0.35);
        ctx.lineTo(-r * 0.95, r * 0.3);
        ctx.lineTo(-r * 0.55, -r * 0.1);
        ctx.lineTo(-r * 0.72, -r * 0.55);
        ctx.lineTo(-r * 0.25, -r * 0.42);
        ctx.lineTo(0, -r * 1.05);
        ctx.lineTo(r * 0.25, -r * 0.42);
        ctx.lineTo(r * 0.72, -r * 0.55);
        ctx.lineTo(r * 0.55, -r * 0.1);
        ctx.lineTo(r * 0.95, r * 0.3);
        ctx.lineTo(r * 0.25, r * 0.35);
        ctx.closePath();
        ctx.fill();
        return;
    }
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.9, -r * 0.4, r * 0.85, r * 0.5, 0, r);
    ctx.bezierCurveTo(-r * 0.85, r * 0.5, -r * 0.9, -r * 0.4, 0, -r);
    ctx.fill();
    ctx.strokeStyle = "rgba(69, 26, 3, 0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(0, r * 0.85);
    ctx.stroke();
}

function drawSakuraPetal(ctx: CanvasRenderingContext2D, r: number) {
    // Classic notched cherry-blossom petal shape
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(r * 0.95, r * 0.35, r * 0.92, -r * 0.55, r * 0.25, -r * 0.78);
    ctx.lineTo(0, -r * 0.46);
    ctx.lineTo(-r * 0.25, -r * 0.78);
    ctx.bezierCurveTo(-r * 0.92, -r * 0.55, -r * 0.95, r * 0.35, 0, r * 0.85);
    ctx.fill();
}

export function WinterSnowfall() {
    const theme = useSiteTheme();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        if (theme === "default") return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        let width = window.innerWidth;
        let height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const densityDivisor =
            theme === "monsoon" ? 9500 : theme === "autumn" ? 22000 : theme === "sakura" ? 19000 : 11500;
        const minCount = theme === "monsoon" ? 75 : theme === "winter" ? 60 : 28;
        const maxCount = theme === "monsoon" ? 160 : theme === "winter" ? 135 : 65;
        const count = Math.max(minCount, Math.min(maxCount, Math.floor((width * height) / densityDivisor)));

        const particles: Particle[] = Array.from({ length: count }, () =>
            createParticle(theme, width, height, true)
        );
        const splashes: { x: number; r: number; maxR: number; opacity: number }[] = [];

        let frame = 0;
        let rafId = 0;

        const drawFrame = () => {
            ctx.clearRect(0, 0, width, height);
            frame += 1;
            const globalWind = Math.sin(frame * 0.004) * 0.35;

            for (const p of particles) {
                if (!prefersReducedMotion) {
                    p.y += p.speedY;
                    p.x +=
                        p.speedX +
                        (theme === "monsoon" ? 0 : globalWind * (p.depth + 0.5) * 0.4) +
                        (p.swayAmp > 0 ? Math.sin(frame * p.swayFreq + p.phase) * p.swayAmp : 0);
                    p.rotation += p.spin;

                    if (theme === "halloween") {
                        if (p.variant === 2) {
                            if (p.x < -60 || p.x > width + 60) {
                                Object.assign(p, createParticle(theme, width, height, false));
                            }
                        } else if (p.y < -24) {
                            Object.assign(p, createParticle(theme, width, height, false));
                        }
                    } else if (p.y > height + 30) {
                        if (theme === "monsoon" && p.depth === 2 && splashes.length < 18 && Math.random() < 0.35) {
                            splashes.push({
                                x: p.x,
                                r: 2,
                                maxR: 12 + Math.random() * 14,
                                opacity: 0.45,
                            });
                        }
                        Object.assign(p, createParticle(theme, width, height, false));
                    }
                    if (theme !== "monsoon" && !(theme === "halloween" && p.variant === 2)) {
                        if (p.x < -25) p.x = width + 20;
                        if (p.x > width + 25) p.x = -20;
                    } else if (theme === "monsoon" && p.x < -40) {
                        p.x = width + Math.random() * 140;
                    }
                }

                if (theme === "winter") {
                    const twinkle = p.variant >= 2 ? 0.72 + 0.28 * Math.sin(frame * 0.04 + p.phase) : 1;
                    const alpha = p.opacity * twinkle;
                    if (p.variant === 3) {
                        ctx.save();
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rotation);
                        ctx.strokeStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
                        ctx.lineWidth = 1.05;
                        ctx.lineCap = "round";
                        drawCrystalFlake(ctx, p.size);
                        ctx.restore();
                    } else if (p.variant === 2) {
                        ctx.fillStyle = `rgba(244, 250, 255, ${alpha.toFixed(3)})`;
                        const r = p.size;
                        const t = Math.max(1.2, r * 0.34);
                        ctx.fillRect(p.x - r, p.y - t / 2, r * 2, t);
                        ctx.fillRect(p.x - t / 2, p.y - r, t, r * 2);
                    } else if (p.variant === 1) {
                        ctx.fillStyle = `rgba(235, 245, 255, ${alpha.toFixed(3)})`;
                        const s = Math.max(1.5, Math.round(p.size));
                        ctx.fillRect(p.x, p.y, s, s);
                    } else {
                        const r = p.size * 0.65;
                        ctx.fillStyle = `rgba(240, 248, 255, ${alpha.toFixed(3)})`;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
                        ctx.fill();
                    }
                } else if (theme === "autumn") {
                    ctx.save();
                    ctx.globalAlpha = p.opacity;
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rotation);
                    ctx.scale(0.85 + 0.25 * Math.sin(frame * 0.03 + p.phase), 1);
                    ctx.fillStyle = p.color;
                    drawAutumnLeaf(ctx, p.size, p.variant);
                    ctx.restore();
                } else if (theme === "sakura") {
                    ctx.save();
                    ctx.globalAlpha = p.opacity;
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rotation);
                    ctx.scale(0.8 + 0.3 * Math.sin(frame * 0.035 + p.phase), 1);
                    ctx.fillStyle = p.color;
                    drawSakuraPetal(ctx, p.size);
                    ctx.restore();
                } else if (theme === "halloween") {
                    if (p.variant === 2) {
                        // Flapping bat silhouette gliding across the haunted screen
                        const flap = Math.sin(frame * 0.22 + p.phase) * p.size * 0.52;
                        ctx.save();
                        ctx.translate(p.x, p.y);
                        ctx.globalAlpha = p.opacity;
                        ctx.fillStyle = "#120718";
                        ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
                        ctx.lineWidth = 0.8;
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.quadraticCurveTo(-p.size * 0.65, -p.size * 0.7 + flap, -p.size * 1.45, -flap * 0.5);
                        ctx.quadraticCurveTo(-p.size * 0.8, p.size * 0.25, -p.size * 0.25, p.size * 0.18);
                        ctx.lineTo(0, p.size * 0.42);
                        ctx.lineTo(p.size * 0.25, p.size * 0.18);
                        ctx.quadraticCurveTo(p.size * 0.8, p.size * 0.25, p.size * 1.45, -flap * 0.5);
                        ctx.quadraticCurveTo(p.size * 0.65, -p.size * 0.7 + flap, 0, 0);
                        ctx.fill();
                        ctx.stroke();
                        // Tiny eerie glowing red eyes
                        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
                        ctx.fillRect(-1.8, -0.5, 1.1, 1.1);
                        ctx.fillRect(0.8, -0.5, 1.1, 1.1);
                        ctx.restore();
                    } else {
                        const pulse = 0.55 + 0.45 * Math.sin(frame * 0.055 + p.phase);
                        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.2);
                        grad.addColorStop(0, p.color);
                        grad.addColorStop(1, "rgba(0,0,0,0)");
                        ctx.save();
                        ctx.globalAlpha = p.opacity * pulse;
                        ctx.fillStyle = grad;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                } else if (theme === "monsoon") {
                    ctx.save();
                    ctx.strokeStyle = `rgba(186, 230, 253, ${p.opacity.toFixed(3)})`;
                    ctx.lineWidth = p.depth === 2 ? 1.4 : 0.9;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x + p.speedX * 1.4, p.y + p.size);
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // Delicate expanding rain ripples along the bottom edge for Monsoon
            if (theme === "monsoon" && splashes.length > 0) {
                for (let i = splashes.length - 1; i >= 0; i--) {
                    const s = splashes[i];
                    if (!prefersReducedMotion) {
                        s.r += 0.55;
                        s.opacity -= 0.018;
                    }
                    if (s.opacity <= 0 || s.r >= s.maxR) {
                        splashes.splice(i, 1);
                        continue;
                    }
                    ctx.save();
                    ctx.strokeStyle = `rgba(153, 246, 228, ${s.opacity.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.ellipse(s.x, height - 10, s.r, s.r * 0.28, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }
            }

            if (!prefersReducedMotion) {
                rafId = window.requestAnimationFrame(drawFrame);
            }
        };

        drawFrame();
        window.addEventListener("resize", resize);

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
        };
    }, [theme]);

    if (theme === "default") return null;

    const vignetteBg =
        theme === "winter"
            ? "radial-gradient(ellipse at top left, rgba(186,230,253,0.12) 0%, transparent 32%), radial-gradient(ellipse at top right, rgba(186,230,253,0.12) 0%, transparent 32%), radial-gradient(ellipse at bottom left, rgba(186,230,253,0.08) 0%, transparent 28%), radial-gradient(ellipse at bottom right, rgba(186,230,253,0.08) 0%, transparent 28%)"
            : theme === "autumn"
              ? "radial-gradient(ellipse at top, rgba(249,115,22,0.12) 0%, transparent 45%), radial-gradient(ellipse at bottom, rgba(180,83,9,0.12) 0%, transparent 42%)"
              : theme === "sakura"
                ? "radial-gradient(ellipse at top left, rgba(244,114,182,0.12) 0%, transparent 38%), radial-gradient(ellipse at top right, rgba(251,207,232,0.1) 0%, transparent 38%)"
                : theme === "halloween"
                  ? "radial-gradient(ellipse at top, rgba(168,85,247,0.2) 0%, transparent 48%), radial-gradient(ellipse at bottom left, rgba(220,38,38,0.18) 0%, transparent 42%), radial-gradient(ellipse at bottom right, rgba(234,88,12,0.18) 0%, transparent 42%), radial-gradient(circle at center, transparent 48%, rgba(5,0,10,0.52) 100%)"
                  : "radial-gradient(ellipse at top, rgba(45,212,191,0.1) 0%, transparent 42%), radial-gradient(ellipse at bottom, rgba(14,116,144,0.12) 0%, transparent 45%)";

    return (
        <>
            {theme === "winter" && (
                <>
                    <div
                        aria-hidden="true"
                        className="winter-aurora pointer-events-none fixed inset-x-0 top-0 z-[1] h-[44vh]"
                    />
                    {/* Delicate crystalline frost ferns in the upper corners */}
                    <WinterFrostCorner className="fixed top-0 left-0 z-[46] w-28 h-28 sm:w-44 sm:h-44 opacity-45" />
                    <WinterFrostCorner className="fixed top-0 right-0 z-[46] w-28 h-28 sm:w-44 sm:h-44 opacity-45 -scale-x-100" />
                    {/* Subtle icy shooting-star streak high in the night sky */}
                    <div
                        aria-hidden="true"
                        className="winter-comet pointer-events-none fixed top-14 left-0 z-[2] h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-sky-200/80 to-white"
                    />
                    {/* Soft glowing bottom snow-mist horizon */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none fixed inset-x-0 bottom-0 z-[43] h-28 sm:h-36 bg-gradient-to-t from-sky-200/12 via-sky-100/5 to-transparent"
                    />
                </>
            )}
            {theme === "sakura" && (
                <>
                    {/* Soft rose-lavender twilight glow */}
                    <div
                        aria-hidden="true"
                        className="sakura-glow pointer-events-none fixed inset-x-0 top-0 z-[1] h-[44vh]"
                    />
                    {/* Graceful cherry blossom branches framing both upper corners */}
                    <SakuraCornerBranch className="fixed top-0 left-0 z-[46] w-32 h-24 sm:w-48 sm:h-36 opacity-90" />
                    <SakuraCornerBranch className="fixed top-0 right-0 z-[46] w-32 h-24 sm:w-48 sm:h-36 opacity-90 -scale-x-100" />
                    {/* Delicate blush mist near bottom horizon */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none fixed inset-x-0 bottom-0 z-[43] h-28 sm:h-36 bg-gradient-to-t from-pink-400/14 via-rose-300/6 to-transparent"
                    />
                </>
            )}
            {theme === "autumn" && (
                <>
                    {/* Warm golden-hour glow across the top sky */}
                    <div
                        aria-hidden="true"
                        className="autumn-sunbeam pointer-events-none fixed inset-x-0 top-0 z-[1] h-[46vh]"
                    />
                    {/* Corner autumn maple branches framing the viewport */}
                    <AutumnCornerBranch className="fixed top-0 left-0 z-[46] w-28 h-24 sm:w-44 sm:h-36 opacity-85" />
                    <AutumnCornerBranch className="fixed top-0 right-0 z-[46] w-28 h-24 sm:w-44 sm:h-36 opacity-85 -scale-x-100" />
                    {/* Cozy fireside amber mist along the bottom horizon */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none fixed inset-x-0 bottom-0 z-[43] h-28 sm:h-36 bg-gradient-to-t from-orange-900/20 via-amber-800/8 to-transparent"
                    />
                </>
            )}
            {theme === "monsoon" && (
                <>
                    <div
                        aria-hidden="true"
                        className="monsoon-flash pointer-events-none fixed inset-0 z-[1] bg-sky-100"
                    />
                    {/* Brooding slate-teal storm clouds in the upper corners */}
                    <MonsoonCloudCorner className="fixed top-0 left-0 z-[46] w-36 h-20 sm:w-52 sm:h-28 opacity-75" />
                    <MonsoonCloudCorner className="fixed top-0 right-0 z-[46] w-36 h-20 sm:w-52 sm:h-28 opacity-75 -scale-x-100" />
                    {/* Cool rainy mist along the bottom horizon */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none fixed inset-x-0 bottom-0 z-[43] h-28 sm:h-40 bg-gradient-to-t from-teal-900/25 via-cyan-900/10 to-transparent"
                    />
                </>
            )}

            {theme === "halloween" && (
                <>
                    {/* Eerie blood-moon haze & flickering horror pulse */}
                    <div
                        aria-hidden="true"
                        className="halloween-flicker pointer-events-none fixed inset-0 z-[1] bg-red-950/50"
                    />
                    {/* Creeping corner cobwebs */}
                    <CornerCobweb className="fixed top-0 left-0 z-[46] w-28 h-28 sm:w-40 sm:h-40 opacity-35" />
                    <CornerCobweb className="fixed top-0 right-0 z-[46] w-28 h-28 sm:w-40 sm:h-40 opacity-35 -scale-x-100" />
                    {/* Floating eerie blood-orange bottom fog */}
                    <div
                        aria-hidden="true"
                        className="halloween-fog pointer-events-none fixed inset-x-0 bottom-0 z-[43] h-32 sm:h-44"
                    />
                </>
            )}

            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-[44]"
                style={{ background: vignetteBg }}
            />

            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="fixed inset-0 z-[45] pointer-events-none select-none"
            />
        </>
    );
}

export function SantaCapIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <path d="M4 21C5 10 14 4 24 6C28 7 31 11 32 16L27 17C26 13 24 11 21 11C17 11 15 16 14 21H4Z" fill="#E11D48" />
            <path d="M11 13C15 8 22 6 26 9C24 8 18 9 13 15L11 13Z" fill="#FB7185" fillOpacity="0.5" />
            <circle cx="31.5" cy="17.5" r="3.4" fill="#F8FAFC" />
            <rect x="2" y="19" width="22" height="5.5" rx="2.75" fill="#F8FAFC" />
        </svg>
    );
}

export function JackOLanternIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 40 36" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Curved stem */}
            <path d="M19 8C19 4 22 2 24 2C24.5 4 23 6 22 8H19Z" fill="#4D7C0F" />
            {/* Pumpkin outer ribs */}
            <ellipse cx="13" cy="21" rx="9" ry="12" fill="#C2410C" />
            <ellipse cx="27" cy="21" rx="9" ry="12" fill="#C2410C" />
            <ellipse cx="20" cy="21" rx="11" ry="13" fill="#EA580C" />
            <ellipse cx="20" cy="21" rx="6.5" ry="12.5" fill="#F97316" fillOpacity="0.45" />
            {/* Evil glowing carved eyes */}
            <polygon points="10.5,18 17.5,19.5 13,13.5" fill="#FEF08A" className="halloween-candle" />
            <polygon points="29.5,18 22.5,19.5 27,13.5" fill="#FEF08A" className="halloween-candle" />
            {/* Triangular nose */}
            <polygon points="18.2,22 21.8,22 20,18.8" fill="#FDE047" className="halloween-candle" />
            {/* Wicked jagged toothy grin */}
            <path
                d="M9.5 24.5L13 27L15.5 24.8L18 28L20 25L22 28L24.5 24.8L27 27L30.5 24.5C28 29.5 24 31 20 31C16 31 12 29.5 9.5 24.5Z"
                fill="#FDE047"
                className="halloween-candle"
            />
        </svg>
    );
}

function CornerCobweb({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <path d="M0 0L120 15M0 0L105 55M0 0L78 88M0 0L45 112M0 0L14 120" stroke="#CBD5E1" strokeWidth="1" strokeOpacity="0.7" />
            <path d="M24 3C21 15 16 20 3 24" stroke="#E2E8F0" strokeWidth="0.9" strokeOpacity="0.7" />
            <path d="M48 6C42 26 30 39 6 48" stroke="#E2E8F0" strokeWidth="0.9" strokeOpacity="0.65" />
            <path d="M74 9C66 42 46 62 9 74" stroke="#E2E8F0" strokeWidth="0.9" strokeOpacity="0.6" />
            <path d="M100 13C89 58 63 85 12 100" stroke="#E2E8F0" strokeWidth="0.85" strokeOpacity="0.5" />
        </svg>
    );
}

export function NavbarThemeLogoAccent({ theme }: { theme: SiteTheme }) {
    if (theme === "winter") {
        return (
            <SantaCapIcon className="absolute -top-2.5 -right-2 w-6 h-5 sm:w-7 sm:h-6 rotate-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]" />
        );
    }
    if (theme === "halloween") {
        return (
            <JackOLanternIcon className="absolute -top-3 -right-2.5 w-6 h-6 sm:w-7 sm:h-7 rotate-6 drop-shadow-[0_0_10px_rgba(249,115,22,0.9)]" />
        );
    }
    if (theme === "sakura") {
        return (
            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="pointer-events-none select-none absolute -top-2 -right-2 w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_6px_rgba(244,114,182,0.7)]">
                <circle cx="14" cy="7" r="4.5" fill="#F9A8D4" />
                <circle cx="20.5" cy="11.8" r="4.5" fill="#F472B6" />
                <circle cx="18" cy="19.5" r="4.5" fill="#FBCFE8" />
                <circle cx="10" cy="19.5" r="4.5" fill="#F472B6" />
                <circle cx="7.5" cy="11.8" r="4.5" fill="#F9A8D4" />
                <circle cx="14" cy="14" r="3" fill="#FEF08A" />
            </svg>
        );
    }
    if (theme === "autumn") {
        return (
            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="pointer-events-none select-none absolute -top-2 -right-2 w-5 h-5 sm:w-6 sm:h-6 rotate-12 drop-shadow-[0_2px_6px_rgba(249,115,22,0.7)]">
                <path d="M14 2C19 8 22 14 14 23C6 14 9 8 14 2Z" fill="#F97316" />
                <path d="M14 6L14 26" stroke="#FED7AA" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        );
    }
    if (theme === "monsoon") {
        return (
            <svg viewBox="0 0 34 30" fill="none" aria-hidden="true" className="pointer-events-none select-none absolute -top-2.5 -right-2.5 w-6 h-5 sm:w-7 sm:h-6 drop-shadow-[0_0_8px_rgba(45,212,191,0.75)]">
                {/* Tiny raincloud */}
                <path d="M9 19H25C28.3 19 31 16.5 31 13.5C31 10.7 28.8 8.4 26 8C25.1 4.6 22 2 18.2 2C13.8 2 10.3 5.4 10.1 9.6C7 9.9 4.5 12.2 4.5 15C4.5 17.3 6.5 19 9 19Z" fill="#94A3B8" />
                {/* Cute lightning bolt */}
                <polygon points="18,16 13.5,22.5 17,22.5 15.5,28 21.5,20.5 17.8,20.5" fill="#7DD3FC" />
            </svg>
        );
    }
    return null;
}

const THEME_BULB_PALETTES: Record<string, { bg: string; glow: string }[]> = {
    winter: [
        { bg: "#F43F5E", glow: "rgba(244,63,94,0.9)" },
        { bg: "#FDE047", glow: "rgba(253,224,71,0.9)" },
        { bg: "#34D399", glow: "rgba(52,211,153,0.9)" },
        { bg: "#7DD3FC", glow: "rgba(125,211,252,0.95)" },
    ],
    autumn: [
        { bg: "#F97316", glow: "rgba(249,115,22,0.9)" },
        { bg: "#F59E0B", glow: "rgba(245,158,11,0.9)" },
        { bg: "#DC2626", glow: "rgba(220,38,38,0.85)" },
        { bg: "#FDE68A", glow: "rgba(253,230,138,0.85)" },
    ],
    sakura: [
        { bg: "#F9A8D4", glow: "rgba(249,168,212,0.9)" },
        { bg: "#F472B6", glow: "rgba(244,114,182,0.9)" },
        { bg: "#FDF2F8", glow: "rgba(253,242,248,0.9)" },
    ],
    halloween: [
        { bg: "#F97316", glow: "rgba(249,115,22,0.95)" },
        { bg: "#EF4444", glow: "rgba(239,68,68,0.95)" },
        { bg: "#A855F7", glow: "rgba(168,85,247,0.95)" },
        { bg: "#84CC16", glow: "rgba(132,204,22,0.9)" },
    ],
};

export function NavbarWinterLights({ theme = "winter" }: { theme?: SiteTheme }) {
    if (theme === "default") return null;

    if (theme === "monsoon") {
        return (
            <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-x-0 -bottom-[14px] flex flex-col items-stretch"
            >
                <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-teal-300/65 to-transparent shadow-[0_0_12px_rgba(45,212,191,0.65)]" />
                <div className="relative flex items-start justify-around px-3 sm:px-6">
                    {Array.from({ length: 22 }, (_, i) => (
                        <span
                            key={i}
                            className={`winter-bulb w-[5px] ${i % 2 === 0 ? "h-[12px]" : "h-[8px]"} rounded-b-full bg-gradient-to-b from-teal-200/80 via-sky-200/55 to-transparent ${i % 2 === 1 ? "hidden sm:block" : "block"}`}
                            style={{ animationDelay: `${((i * 0.29) % 2.1).toFixed(2)}s` }}
                        />
                    ))}
                </div>
            </div>
        );
    }

    const palette = THEME_BULB_PALETTES[theme] || THEME_BULB_PALETTES.winter;
    const bulbCount = 26;

    return (
        <>
            {theme === "winter" && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 top-0 h-[5px] opacity-85"
                    style={{
                        backgroundImage:
                            "radial-gradient(ellipse 26px 5px at 18px 0px, rgba(240,248,255,0.92) 60%, transparent 64%), radial-gradient(ellipse 34px 6px at 66px 0px, rgba(224,242,254,0.88) 60%, transparent 64%), radial-gradient(ellipse 28px 5px at 118px 0px, rgba(248,250,252,0.9) 60%, transparent 64%)",
                        backgroundSize: "140px 6px",
                        backgroundRepeat: "repeat-x",
                    }}
                />
            )}

            <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-x-0 -bottom-[20px] flex flex-col items-stretch"
            >
                <div
                    className={`h-[2px] w-full bg-gradient-to-r from-transparent ${
                        theme === "autumn"
                            ? "via-orange-300/50"
                            : theme === "sakura"
                              ? "via-pink-200/55"
                              : theme === "halloween"
                                ? "via-purple-400/55"
                                : "via-sky-100/55"
                    } to-transparent`}
                />

                <div className="relative flex items-start justify-around px-2 sm:px-5 pb-1">
                    {Array.from({ length: bulbCount }, (_, i) => {
                        const color = palette[i % palette.length];
                        const delay = `${((i * 0.23) % 2.2).toFixed(2)}s`;
                        const showIcicle = theme === "winter" && i % 3 === 1;
                        const icicleH = i % 6 === 1 ? "h-[14px]" : "h-[10px]";
                        const showPumpkin = theme === "halloween" && i % 4 === 1;
                        const showBloodDrip = theme === "halloween" && i % 4 === 3;
                        const showLantern = theme === "autumn" && i % 5 === 2;
                        const showSakuraLantern = theme === "sakura" && i % 5 === 2;

                        return (
                            <div
                                key={i}
                                className={`flex flex-col items-center ${
                                    i % 2 === 1 ? "hidden sm:flex" : "flex"
                                }`}
                            >
                                {showPumpkin ? (
                                    <JackOLanternIcon className="w-6 h-6 -mt-0.5 drop-shadow-[0_0_10px_rgba(249,115,22,0.9)]" />
                                ) : showBloodDrip ? (
                                    <span className="w-[6px] h-[14px] rounded-b-full bg-gradient-to-b from-[#7F1D1D] via-[#DC2626] to-[#991B1B]/40 shadow-[0_0_8px_rgba(220,38,38,0.7)]" />
                                ) : showLantern ? (
                                    <span
                                        className="winter-bulb flex flex-col items-center"
                                        style={{ animationDelay: delay }}
                                    >
                                        <span className="w-[2px] h-[3px] bg-amber-900" />
                                        <span className="w-[12px] h-[14px] rounded-sm bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#C2410C] border border-amber-950/60 shadow-[0_0_12px_2.5px_rgba(245,158,11,0.8)]" />
                                    </span>
                                ) : showSakuraLantern ? (
                                    <span
                                        className="winter-bulb flex flex-col items-center"
                                        style={{ animationDelay: delay }}
                                    >
                                        <span className="w-[2px] h-[3px] bg-pink-200/70" />
                                        <span className="w-[12px] h-[14px] rounded-full bg-gradient-to-b from-[#FDF2F8] via-[#F9A8D4] to-[#EC4899] border border-pink-900/40 shadow-[0_0_12px_2.5px_rgba(244,114,182,0.85)]" />
                                    </span>
                                ) : showIcicle ? (
                                    <span
                                        className={`w-[6px] ${icicleH} rounded-b-full bg-gradient-to-b from-white/80 via-sky-200/60 to-sky-100/5 shadow-[0_0_7px_rgba(186,230,253,0.65)]`}
                                    />
                                ) : (
                                    <>
                                        <span className="w-[2px] h-[4px] bg-white/45 rounded-full" />
                                        <span
                                            className="winter-bulb w-[10px] h-[12px] rounded-full"
                                            style={{
                                                backgroundColor: color.bg,
                                                boxShadow: `0 0 13px 2.5px ${color.glow}`,
                                                animationDelay: delay,
                                            }}
                                        />
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

function WinterFrostCorner({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Main crystal ice fronds */}
            <path d="M0 0L68 62M16 0L46 38M0 16L38 46M36 0L52 24M0 36L24 52" stroke="#BAE6FD" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />
            <path d="M22 20L36 18M22 20L20 34M40 36L56 32M40 36L36 52M54 50L68 48M54 50L50 64" stroke="#E0F2FE" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.75" />
            {/* Tiny glistening corner stars */}
            <circle cx="14" cy="14" r="1.8" fill="#F0F9FF" />
            <circle cx="46" cy="18" r="1.2" fill="#BAE6FD" />
            <circle cx="18" cy="46" r="1.2" fill="#BAE6FD" />
            <circle cx="64" cy="58" r="1.5" fill="#F0F9FF" />
        </svg>
    );
}

function MonsoonCloudCorner({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 180 90" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <ellipse cx="26" cy="14" rx="52" ry="30" fill="#1E293B" />
            <ellipse cx="78" cy="10" rx="44" ry="26" fill="#0F172A" />
            <ellipse cx="126" cy="4" rx="36" ry="20" fill="#1E293B" fillOpacity="0.8" />
            {/* Subtle silver-teal moonlight rim */}
            <path d="M0 40C20 44 48 42 70 30C92 34 114 28 136 18" stroke="#5EEAD4" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

function MonsoonUmbrellaIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <path d="M18 4V29C18 31.2 16.2 33 14 33C12.2 33 11 31.8 11 30.2" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <path d="M3 19C3 10.7 9.7 5 18 5C26.3 5 33 10.7 33 19C29.5 16.8 25.5 16.8 23 19C20.5 16.8 15.5 16.8 13 19C10.5 16.8 6.5 16.8 3 19Z" fill="#0D9488" />
            <path d="M18 5C14 8 12.5 13 13 19C15.5 16.8 20.5 16.8 23 19C23.5 13 22 8 18 5Z" fill="#2DD4BF" fillOpacity="0.7" />
        </svg>
    );
}

function MonsoonPaperBoatIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 36 22" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <polygon points="18,2 11,14 25,14" fill="#F1F5F9" />
            <polygon points="3,12 33,12 27,20 9,20" fill="#CBD5E1" />
            <polygon points="3,12 18,14 9,20" fill="#E2E8F0" />
            <polygon points="33,12 18,14 27,20" fill="#94A3B8" />
        </svg>
    );
}

function MonsoonChaiIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 28 34" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Cozy steaming chai curls */}
            <path d="M10 11C8 7 12 5 10 2" stroke="#CCFBF1" strokeWidth="1.4" strokeLinecap="round" className="autumn-steam" />
            <path d="M17 11C15 7 19 5 17 2" stroke="#99F6E4" strokeWidth="1.4" strokeLinecap="round" className="autumn-steam" style={{ animationDelay: "0.8s" }} />
            {/* Cutting chai glass */}
            <path d="M7 13H21L19.5 30H8.5L7 13Z" fill="#D97706" fillOpacity="0.85" stroke="#BAE6FD" strokeOpacity="0.65" strokeWidth="1.2" />
            <path d="M7.6 18H20.4" stroke="#FEF3C7" strokeOpacity="0.65" strokeWidth="1.2" />
        </svg>
    );
}

function SakuraCornerBranch({ className = "" }: { className?: string }) {
    const blossoms = [
        { x: 24, y: 16, r: 5.5 },
        { x: 46, y: 24, r: 6.2 },
        { x: 64, y: 15, r: 5 },
        { x: 74, y: 40, r: 5.8 },
        { x: 96, y: 20, r: 5.4 },
        { x: 118, y: 12, r: 4.5 },
        { x: 36, y: 48, r: 5.2 },
        { x: 108, y: 42, r: 4.8 },
    ];
    return (
        <svg viewBox="0 0 160 110" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Plum-bark curving branches */}
            <path d="M-4 6C28 18 60 22 96 18C118 15 136 8 150 2" stroke="#4A2535" strokeWidth="3" strokeLinecap="round" />
            <path d="M28 16C34 34 44 46 58 58" stroke="#4A2535" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M68 20C76 34 90 42 110 44" stroke="#4A2535" strokeWidth="1.6" strokeLinecap="round" />
            {/* Cherry blossom clusters */}
            {blossoms.map((b, idx) => (
                <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
                    <circle cx="0" cy={-b.r * 0.72} r={b.r * 0.56} fill="#FBCFE8" />
                    <circle cx={b.r * 0.68} cy={-b.r * 0.22} r={b.r * 0.56} fill="#F9A8D4" />
                    <circle cx={b.r * 0.42} cy={b.r * 0.58} r={b.r * 0.56} fill="#FCE7F3" />
                    <circle cx={-b.r * 0.42} cy={b.r * 0.58} r={b.r * 0.56} fill="#F472B6" fillOpacity="0.9" />
                    <circle cx={-b.r * 0.68} cy={-b.r * 0.22} r={b.r * 0.56} fill="#F9A8D4" />
                    <circle cx="0" cy="0" r={b.r * 0.34} fill="#FEF08A" />
                </g>
            ))}
        </svg>
    );
}

function SakuraToriiIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 38 36" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Curved top kasagi beam */}
            <path d="M2 8C10 10.5 28 10.5 36 8L35 4.5C27 7 11 7 3 4.5L2 8Z" fill="#BE123C" />
            <rect x="6" y="13" width="26" height="3.2" rx="1" fill="#E11D48" />
            {/* Pillars */}
            <rect x="9" y="9" width="3.8" height="26" rx="1" fill="#E11D48" />
            <rect x="25.2" y="9" width="3.8" height="26" rx="1" fill="#E11D48" />
            {/* Center plaque */}
            <rect x="17" y="9" width="4" height="6" rx="0.8" fill="#1F1221" stroke="#FBCFE8" strokeWidth="0.8" />
            {/* Dark stone bases */}
            <rect x="8" y="31" width="5.8" height="4" rx="1" fill="#1E1B24" />
            <rect x="24.2" y="31" width="5.8" height="4" rx="1" fill="#1E1B24" />
        </svg>
    );
}

function SakuraTeacupIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 28 32" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Delicate curling matcha/tea steam */}
            <path d="M10 11C8 8 12 6 10 2" stroke="#FCE7F3" strokeWidth="1.4" strokeLinecap="round" className="autumn-steam" />
            <path d="M18 11C16 7 20 5 18 2" stroke="#F9A8D4" strokeWidth="1.4" strokeLinecap="round" className="autumn-steam" style={{ animationDelay: "0.9s" }} />
            {/* Ceramic cup */}
            <path d="M6 14H22L20 26C19.6 28.2 17.8 29.5 15.6 29.5H12.4C10.2 29.5 8.4 28.2 8 26L6 14Z" fill="#FDF2F8" fillOpacity="0.92" />
            <rect x="6" y="13.5" width="16" height="2.4" rx="1.2" fill="#F472B6" />
            {/* Tiny blossom emblem */}
            <circle cx="14" cy="22" r="2.6" fill="#F9A8D4" />
            <circle cx="14" cy="22" r="0.9" fill="#FEF08A" />
        </svg>
    );
}

function AutumnCornerBranch({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Organic dark bark branch */}
            <path d="M-4 8C24 22 52 24 88 18C108 14 128 8 144 2" stroke="#3B1D0A" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M32 19C40 36 52 46 66 56" stroke="#3B1D0A" strokeWidth="2" strokeLinecap="round" />
            <path d="M74 19C82 32 92 40 104 42" stroke="#3B1D0A" strokeWidth="1.6" strokeLinecap="round" />
            {/* Clusters of warm autumn leaves */}
            <path d="M22 14C28 24 22 34 12 36C10 26 14 16 22 14Z" fill="#EA580C" />
            <path d="M40 24C48 26 52 38 42 46C34 40 32 28 40 24Z" fill="#F59E0B" />
            <path d="M62 46C72 46 76 58 68 68C58 62 56 52 62 46Z" fill="#DC2626" />
            <path d="M52 16C62 12 72 20 68 30C58 32 50 24 52 16Z" fill="#D97706" />
            <path d="M84 22C94 24 98 36 90 42C80 38 78 28 84 22Z" fill="#F97316" />
            <path d="M104 36C114 34 122 44 114 52C104 52 98 44 104 36Z" fill="#B45309" />
            <path d="M116 12C126 10 132 18 128 26C120 26 112 20 116 12Z" fill="#EA580C" />
        </svg>
    );
}

function AutumnMushroomIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 26 28" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <rect x="9.5" y="14" width="7" height="12" rx="2.5" fill="#FEF3C7" />
            <path d="M2 15C2 7 7 2 13 2C19 2 24 7 24 15H2Z" fill="#DC2626" />
            <circle cx="9" cy="8.5" r="2" fill="#FEF3C7" />
            <circle cx="17" cy="7.5" r="1.6" fill="#FEF3C7" />
            <circle cx="14" cy="12" r="1.4" fill="#FEF3C7" />
        </svg>
    );
}

function AutumnMugIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 34 38" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Cozy curling steam */}
            <path d="M10 13C8 9 12 7 10 3" stroke="#FED7AA" strokeWidth="1.6" strokeLinecap="round" className="autumn-steam" />
            <path d="M16 13C14 8 18 6 16 2" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" className="autumn-steam" style={{ animationDelay: "0.7s" }} />
            <path d="M22 13C20 9 24 7 22 3" stroke="#FED7AA" strokeWidth="1.4" strokeLinecap="round" className="autumn-steam" style={{ animationDelay: "1.3s" }} />
            {/* Mug handle */}
            <path d="M25 20H28C30.2 20 32 21.8 32 24V26C32 28.2 30.2 30 28 30H25" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
            {/* Mug body */}
            <rect x="6" y="16" width="19" height="19" rx="3.5" fill="#C2410C" />
            <rect x="6" y="16" width="19" height="4" rx="2" fill="#78350F" />
            {/* Cozy gold stripe */}
            <rect x="6" y="25" width="19" height="2.4" fill="#F59E0B" fillOpacity="0.85" />
        </svg>
    );
}

function AutumnAcornIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 22 26" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <path d="M11 5V2" stroke="#451A03" strokeWidth="2" strokeLinecap="round" />
            <path d="M4 13C4 19 7.5 23 11 24C14.5 23 18 19 18 13H4Z" fill="#B45309" />
            <path d="M2.5 13C2.5 8 6.3 5 11 5C15.7 5 19.5 8 19.5 13H2.5Z" fill="#78350F" />
        </svg>
    );
}

function WinterPineIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 40" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            <rect x="13.5" y="33" width="5" height="6" rx="1" fill="#451A03" />
            <polygon points="16,14 4,34 28,34" fill="#064E3B" />
            <polygon points="16,8 6,25 26,25" fill="#047857" />
            <polygon points="16,2 9,16 23,16" fill="#059669" />
            {/* Snowy frosting caps */}
            <path d="M16 2L11.8 10.5C13.5 11.5 18.5 11.5 20.2 10.5L16 2Z" fill="#F0F9FF" />
            <path d="M10.5 18C13.5 20 18.5 20 21.5 18L23 20.5C19 22.8 13 22.8 9 20.5L10.5 18Z" fill="#E0F2FE" fillOpacity="0.9" />
            <path d="M7.5 27.5C12 30.2 20 30.2 24.5 27.5L26 30C21 32.8 11 32.8 6 30L7.5 27.5Z" fill="#BAE6FD" fillOpacity="0.85" />
            {/* Tiny warm ornament dots */}
            <circle cx="12" cy="28" r="1.3" fill="#F43F5E" className="winter-bulb" />
            <circle cx="20" cy="24" r="1.2" fill="#FDE047" className="winter-bulb" style={{ animationDelay: "0.7s" }} />
            <circle cx="15" cy="17" r="1.1" fill="#38BDF8" className="winter-bulb" style={{ animationDelay: "1.3s" }} />
        </svg>
    );
}

function SnowmanIcon({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 42" fill="none" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
            {/* Cozy top hat */}
            <rect x="8.5" y="7" width="15" height="2.4" rx="1.2" fill="#1E293B" />
            <rect x="11" y="1" width="10" height="7" rx="1" fill="#0F172A" />
            <rect x="11" y="5.5" width="10" height="1.6" fill="#E11D48" />
            {/* Head & body */}
            <circle cx="16" cy="14.5" r="6" fill="#F8FAFC" />
            <circle cx="16" cy="29" r="9.5" fill="#F1F5F9" />
            {/* Eyes */}
            <circle cx="13.8" cy="13.3" r="0.9" fill="#0F172A" />
            <circle cx="18.2" cy="13.3" r="0.9" fill="#0F172A" />
            {/* Carrot nose */}
            <polygon points="16,14.8 22.2,16 16,16.8" fill="#F97316" />
            {/* Cozy red scarf */}
            <rect x="10.2" y="19.3" width="11.6" height="3" rx="1.5" fill="#E11D48" />
            <rect x="18.2" y="21" width="2.8" height="6.5" rx="1.2" fill="#BE123C" />
            {/* Coal buttons */}
            <circle cx="16" cy="26.5" r="1.1" fill="#0F172A" />
            <circle cx="16" cy="30.5" r="1.1" fill="#0F172A" />
        </svg>
    );
}

export function FooterWinterSnow({ theme = "winter" }: { theme?: SiteTheme }) {
    if (theme === "winter") {
        return (
            <>
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 -top-[6px] h-[7px]"
                    style={{
                        backgroundImage:
                            "radial-gradient(ellipse 30px 7px at 22px 7px, rgba(241,245,249,0.92) 60%, transparent 64%), radial-gradient(ellipse 38px 8px at 78px 7px, rgba(224,242,254,0.85) 60%, transparent 64%), radial-gradient(ellipse 26px 6px at 132px 7px, rgba(248,250,252,0.9) 60%, transparent 64%)",
                        backgroundSize: "160px 8px",
                        backgroundRepeat: "repeat-x",
                    }}
                />
                {/* Snowy pine grove + cheerful snowman perched along the footer edge */}
                <WinterPineIcon className="hidden sm:block absolute -top-9 left-4 w-7 h-9 drop-shadow-[0_0_8px_rgba(186,230,253,0.45)]" />
                <SnowmanIcon className="hidden sm:block absolute -top-10 left-12 w-7 h-10 drop-shadow-[0_0_8px_rgba(240,248,255,0.5)]" />
                <WinterPineIcon className="hidden sm:block absolute -top-8 left-20 w-6 h-8 opacity-90 drop-shadow-[0_0_8px_rgba(186,230,253,0.4)]" />
                <WinterPineIcon className="hidden sm:block absolute -top-9 right-5 w-7 h-9 drop-shadow-[0_0_8px_rgba(186,230,253,0.45)]" />
                <WinterPineIcon className="hidden sm:block absolute -top-7 right-14 w-5 h-7 opacity-90 drop-shadow-[0_0_8px_rgba(186,230,253,0.4)]" />
            </>
        );
    }

    if (theme === "halloween") {
        return (
            <>
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 -top-[2px] h-[3px] bg-gradient-to-r from-[#7F1D1D] via-[#A855F7]/70 to-[#EA580C]"
                />
                <JackOLanternIcon className="hidden sm:block absolute -top-7 left-5 w-9 h-8 -rotate-6 drop-shadow-[0_0_14px_rgba(249,115,22,0.85)]" />
                <JackOLanternIcon className="hidden sm:block absolute -top-6 left-16 w-6 h-6 rotate-6 opacity-90 drop-shadow-[0_0_10px_rgba(249,115,22,0.75)]" />
                <JackOLanternIcon className="hidden sm:block absolute -top-7 right-6 w-9 h-8 rotate-6 drop-shadow-[0_0_14px_rgba(249,115,22,0.85)]" />
            </>
        );
    }

    if (theme === "autumn") {
        return (
            <>
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 -top-[2px] h-[3px] bg-gradient-to-r from-[#78350F] via-[#F97316]/80 to-[#B45309]"
                />
                <AutumnMushroomIcon className="hidden sm:block absolute -top-6 left-4 w-6 h-7 drop-shadow-[0_0_8px_rgba(220,38,38,0.45)]" />
                <AutumnAcornIcon className="hidden sm:block absolute -top-5 left-11 w-5 h-6 rotate-12 opacity-95" />
                <AutumnMugIcon className="hidden sm:block absolute -top-8 right-5 w-8 h-9 drop-shadow-[0_0_12px_rgba(249,115,22,0.55)]" />
                <AutumnAcornIcon className="hidden sm:block absolute -top-5 right-14 w-5 h-6 -rotate-12 opacity-90" />
            </>
        );
    }

    if (theme === "sakura") {
        return (
            <>
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 -top-[2px] h-[3px] bg-gradient-to-r from-[#EC4899]/70 via-[#FBCFE8]/85 to-[#F472B6]/70"
                />
                <SakuraToriiIcon className="hidden sm:block absolute -top-8 left-5 w-9 h-8 drop-shadow-[0_0_10px_rgba(244,114,182,0.65)]" />
                <SakuraTeacupIcon className="hidden sm:block absolute -top-7 right-6 w-7 h-8 drop-shadow-[0_0_10px_rgba(249,168,212,0.6)]" />
            </>
        );
    }

    if (theme === "monsoon") {
        return (
            <>
                <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-x-0 -top-[2px] h-[3px] bg-gradient-to-r from-[#0F766E]/80 via-[#5EEAD4]/75 to-[#0284C7]/75"
                />
                <MonsoonUmbrellaIcon className="hidden sm:block absolute -top-8 left-4 w-8 h-8 -rotate-6 drop-shadow-[0_0_10px_rgba(45,212,191,0.55)]" />
                <MonsoonPaperBoatIcon className="hidden sm:block absolute -top-4 left-14 w-8 h-5 opacity-90 drop-shadow-[0_0_6px_rgba(186,230,253,0.45)]" />
                <MonsoonChaiIcon className="hidden sm:block absolute -top-8 right-6 w-7 h-8 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
            </>
        );
    }

    return null;
}
