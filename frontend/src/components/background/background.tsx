"use client";
import Image from "next/image";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { BACKGROUND_POSTERS } from "./backgroundPosters";

interface PosterTileProps {
    src: string;
    index: number;
    isGlowing: boolean;
    onSettled: () => void;
}

const PosterTile = memo(function PosterTile({ src, index, isGlowing, onSettled }: PosterTileProps) {
    const settledRef = useRef(false);
    const [loaded, setLoaded] = useState(false);

    const markSettled = useCallback(
        (didLoad: boolean) => {
            if (didLoad) setLoaded(true);
            if (!settledRef.current) {
                settledRef.current = true;
                onSettled();
            }
        },
        [onSettled]
    );

    return (
        <div
            className={`relative w-full h-full transition-all duration-700 ease-in-out ${
                isGlowing
                    ? "z-20 scale-[1.06] rounded-sm ring-1 ring-[#D4AF37]/75 shadow-[0_0_20px_rgba(212,175,55,0.55)] brightness-110 saturate-115"
                    : "z-0 scale-100 brightness-100"
            }`}
        >
            <div className="relative w-full h-full overflow-hidden rounded-[inherit]">
                <Image
                    src={src}
                    alt={`poster-${index}`}
                    fill
                    sizes="(max-width: 768px) 20vw, 8vw"
                    unoptimized
                    onLoad={() => markSettled(true)}
                    onError={() => markSettled(false)}
                    className={`object-cover transition-opacity duration-500 ease-out ${
                        loaded ? "opacity-100" : "opacity-0"
                    }`}
                />
            </div>
            {/* Per-tile cinema scrim: darkens resting tiles, softens on the glowing tile */}
            <div
                className={`absolute inset-0 pointer-events-none rounded-[inherit] transition-all duration-700 ${
                    isGlowing
                        ? "bg-[#0A0B0F]/35"
                        : "bg-[#0A0B0F]/72"
                }`}
            />
        </div>
    );
});

export default function Background() {
    const posters = BACKGROUND_POSTERS;
    const [visibleCount, setVisibleCount] = useState(0);
    const [settledCount, setSettledCount] = useState(0);
    const [glowIndex, setGlowIndex] = useState<number | null>(null);

    const handleSettled = useCallback(() => {
        setSettledCount((prev) => prev + 1);
    }, []);

    useEffect(() => {
        if (posters.length === 0 || visibleCount >= posters.length) return;

        const interval = setInterval(() => {
            setVisibleCount((prev) => {
                if (prev >= posters.length) {
                    clearInterval(interval);
                    return prev;
                }
                return prev + 1;
            });
        }, 55);

        return () => clearInterval(interval);
    }, [posters, visibleCount]);

    const allLoaded =
        posters.length > 0 &&
        visibleCount >= posters.length &&
        settledCount >= posters.length;

    useEffect(() => {
        if (!allLoaded) return;

        const pickNextIndex = (prev: number | null) => {
            if (posters.length <= 1) return 0;
            let next = Math.floor(Math.random() * posters.length);
            while (next === prev) {
                next = Math.floor(Math.random() * posters.length);
            }
            return next;
        };

        setGlowIndex((prev) => pickNextIndex(prev));

        const glowInterval = setInterval(() => {
            setGlowIndex((prev) => pickNextIndex(prev));
        }, 900);

        return () => clearInterval(glowInterval);
    }, [allLoaded, posters.length]);

    return (
        <>
            <div className="fixed inset-0 -z-20 grid grid-cols-5 md:grid-cols-14 auto-rows-[150px]">
                {posters.slice(0, visibleCount).map((poster, i) => (
                    <PosterTile
                        key={`${i}-${poster}`}
                        src={poster}
                        index={i}
                        isGlowing={glowIndex === i}
                        onSettled={handleSettled}
                    />
                ))}
            </div>
            <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#0A0B0F]/45 via-transparent to-[#0A0B0F]/80 pointer-events-none"></div>
        </>
    );
}
