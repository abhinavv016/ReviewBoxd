import { prisma } from "@/lib/prisma";
import {
    FRANCHISES,
    getAllFranchiseMediaIds,
    getFranchiseBySlug,
    type FranchiseDef,
    type FranchiseMediaType,
} from "./franchises";

export interface FranchiseCardData {
    slug: string;
    name: string;
    shortName: string;
    tagline: string;
    category: FranchiseDef["category"];
    accentColor: string;
    coverBackdrop: string | null;
    coverPoster: string | null;
    totalCount: number;
    movieCount: number;
    tvCount: number;
    watchedCount: number;
    progressPct: number;
}

export interface HydratedFranchiseItem {
    id: number;
    mediaType: FranchiseMediaType;
    title: string;
    year: number;
    releaseOrder: number;
    watchOrder: number;
    note?: string;
    posterPath: string | null;
    releaseDate: string | null;
    voteAverage: number;
    overview: string;
    watched: boolean;
}

export interface FranchiseDetailData {
    slug: string;
    name: string;
    shortName: string;
    tagline: string;
    category: FranchiseDef["category"];
    accentColor: string;
    coverBackdrop: string | null;
    totalCount: number;
    watchedCount: number;
    progressPct: number;
    items: HydratedFranchiseItem[];
}

interface BackendContentPayload {
    details?: {
        title?: string;
        name?: string;
        poster_path?: string | null;
        backdrop_path?: string | null;
        release_date?: string | null;
        first_air_date?: string | null;
        vote_average?: number;
        overview?: string;
    };
}

function normalizeImage(path?: string | null, size = "w500"): string | null {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `https://image.tmdb.org/t/p/${size}${path.startsWith("/") ? path : `/${path}`}`;
}

async function fetchContentMeta(
    mediaType: FranchiseMediaType,
    id: number
): Promise<BackendContentPayload["details"] | null> {
    const backendUrl = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
    try {
        const res = await fetch(`${backendUrl}/content/${mediaType}/${id}`, {
            next: { revalidate: 86400, tags: ["tmdb", "tmdb-details"] },
            signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as BackendContentPayload;
        return json?.details ?? null;
    } catch {
        return null;
    }
}

async function getWatchedIdSet(userId?: string | null, candidateIds?: string[]): Promise<Set<string>> {
    if (!userId) return new Set();
    try {
        const rows = await prisma.watchedMovie.findMany({
            where: {
                userId,
                ...(candidateIds && candidateIds.length > 0 ? { mediaId: { in: candidateIds } } : {}),
            },
            select: { mediaId: true },
        });
        return new Set(rows.map((r) => String(r.mediaId)));
    } catch {
        return new Set();
    }
}

export async function getFranchiseOverview(userId?: string | null): Promise<FranchiseCardData[]> {
    const allIds = getAllFranchiseMediaIds();
    const [watchedSet, covers] = await Promise.all([
        getWatchedIdSet(userId, allIds),
        Promise.all(
            FRANCHISES.map((f) => fetchContentMeta(f.coverMediaType, f.coverId))
        ),
    ]);

    return FRANCHISES.map((f, idx) => {
        const meta = covers[idx];
        const totalCount = f.items.length;
        const movieCount = f.items.filter((i) => i.mediaType === "movie").length;
        const tvCount = f.items.filter((i) => i.mediaType === "tv").length;
        const watchedCount = f.items.filter((i) => watchedSet.has(String(i.id))).length;
        const progressPct =
            totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;

        return {
            slug: f.slug,
            name: f.name,
            shortName: f.shortName,
            tagline: f.tagline,
            category: f.category,
            accentColor: f.accentColor,
            coverBackdrop: normalizeImage(meta?.backdrop_path, "w780"),
            coverPoster: normalizeImage(meta?.poster_path, "w500"),
            totalCount,
            movieCount,
            tvCount,
            watchedCount,
            progressPct,
        };
    });
}

export async function getFranchiseDetail(
    slug: string,
    userId?: string | null
): Promise<FranchiseDetailData | null> {
    const def = getFranchiseBySlug(slug);
    if (!def) return null;

    const itemIds = def.items.map((i) => String(i.id));
    const [watchedSet, coverMeta, hydratedMeta] = await Promise.all([
        getWatchedIdSet(userId, itemIds),
        fetchContentMeta(def.coverMediaType, def.coverId),
        Promise.all(def.items.map((item) => fetchContentMeta(item.mediaType, item.id))),
    ]);

    const items: HydratedFranchiseItem[] = def.items.map((item, idx) => {
        const meta = hydratedMeta[idx];
        const releaseDate = meta?.release_date || meta?.first_air_date || null;
        return {
            id: item.id,
            mediaType: item.mediaType,
            title: meta?.title || meta?.name || item.title,
            year: item.year,
            releaseOrder: item.releaseOrder,
            watchOrder: item.watchOrder,
            ...(item.note ? { note: item.note } : {}),
            posterPath: normalizeImage(meta?.poster_path, "w342"),
            releaseDate,
            voteAverage: Number(meta?.vote_average ?? 0),
            overview: String(meta?.overview || ""),
            watched: watchedSet.has(String(item.id)),
        };
    });

    const totalCount = items.length;
    const watchedCount = items.filter((i) => i.watched).length;
    const progressPct = totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;

    return {
        slug: def.slug,
        name: def.name,
        shortName: def.shortName,
        tagline: def.tagline,
        category: def.category,
        accentColor: def.accentColor,
        coverBackdrop: normalizeImage(coverMeta?.backdrop_path, "w1280"),
        totalCount,
        watchedCount,
        progressPct,
        items,
    };
}
