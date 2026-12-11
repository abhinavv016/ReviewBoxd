import axios from "axios";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

export function normalizeMediaType(mediaType?: string | null): "movie" | "tv" {
    return mediaType === "tv" ? "tv" : "movie";
}

export function formatPosterUrl(posterPath?: string | null): string | null {
    if (!posterPath) return null;
    return posterPath.startsWith("http")
        ? posterPath
        : `https://image.tmdb.org/t/p/w500${posterPath}`;
}

export async function getUserExclusions(userId: string): Promise<{
    excludeIds: string[];
    watchlistKeys: string[];
}> {
    const [watched, watchlist] = await Promise.all([
        prisma.watchedMovie.findMany({
            where: { userId },
            select: {
                mediaId: true,
                media: { select: { mediaType: true } },
            },
        }),
        prisma.watchlist.findMany({
            where: { userId },
            select: {
                mediaId: true,
                mediaType: true,
            },
        }),
    ]);

    const excludeSet = new Set<string>();
    const watchlistKeys: string[] = [];

    for (const w of watched) {
        const type = normalizeMediaType(w.media?.mediaType);
        excludeSet.add(`${type}:${w.mediaId}`);
    }

    for (const wl of watchlist) {
        const type = normalizeMediaType(wl.mediaType);
        const key = `${type}:${wl.mediaId}`;
        excludeSet.add(key);
        watchlistKeys.push(key);
    }

    return {
        excludeIds: Array.from(excludeSet),
        watchlistKeys,
    };
}

export function handleBackendAxiosError(err: unknown, fallbackMessage: string) {
    if (axios.isAxiosError(err)) {
        const status = err.response?.status || 502;
        const message =
            (err.response?.data as { error?: string } | undefined)?.error ||
            err.message ||
            fallbackMessage;
        return NextResponse.json({ success: false, error: message }, { status });
    }
    console.error(fallbackMessage, err);
    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}
