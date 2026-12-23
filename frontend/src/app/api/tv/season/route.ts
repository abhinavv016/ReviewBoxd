import { NextRequest, NextResponse } from "next/server";

export interface TvEpisodeItem {
    id: number;
    episode_number: number;
    season_number: number;
    name: string;
    overview: string;
    air_date: string | null;
    runtime: number | null;
    still_path: string | null;
    vote_average: number;
    vote_count: number;
}

export async function GET(req: NextRequest) {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    const seasonRaw = req.nextUrl.searchParams.get("season")?.trim();

    if (!id || !/^\d+$/.test(id)) {
        return NextResponse.json({ error: "Invalid TV series id" }, { status: 400 });
    }
    if (!seasonRaw || !/^\d+$/.test(seasonRaw)) {
        return NextResponse.json({ error: "Invalid season number" }, { status: 400 });
    }

    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";

    try {
        const res = await fetch(`${backendUrl}/content/tv/${id}/season/${seasonRaw}`, {
            next: { revalidate: 86400, tags: ["tmdb", "tmdb-season", `tmdb-season-${id}-${seasonRaw}`] },
            signal: AbortSignal.timeout(10000),
        });

        if (!res.ok) {
            return NextResponse.json(
                { error: `Failed to fetch season ${seasonRaw}` },
                { status: res.status }
            );
        }

        const payload = await res.json();
        const seasonObj = payload?.Seasons ?? payload;
        const rawEpisodes: unknown[] = Array.isArray(seasonObj?.episodes)
            ? seasonObj.episodes
            : [];

        interface RawTmdbEpisode {
            id?: number;
            episode_number?: number;
            season_number?: number;
            name?: string;
            overview?: string;
            air_date?: string | null;
            runtime?: number | null;
            still_path?: string | null;
            vote_average?: number;
            vote_count?: number;
        }

        const episodes: TvEpisodeItem[] = (rawEpisodes as RawTmdbEpisode[]).map((ep) => ({
            id: Number(ep.id),
            episode_number: Number(ep.episode_number),
            season_number: Number(ep.season_number ?? seasonRaw),
            name: String(ep.name || `Episode ${ep.episode_number}`),
            overview: String(ep.overview || ""),
            air_date: ep.air_date || null,
            runtime: typeof ep.runtime === "number" && ep.runtime > 0 ? ep.runtime : null,
            still_path: ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : null,
            vote_average: Number(ep.vote_average ?? 0),
            vote_count: Number(ep.vote_count ?? 0),
        }));

        return NextResponse.json(
            {
                season_number: Number(seasonObj?.season_number ?? seasonRaw),
                name: seasonObj?.name || `Season ${seasonRaw}`,
                episodes,
            },
            {
                headers: {
                    "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
                },
            }
        );
    } catch (err) {
        console.error("Failed fetching TV season:", err);
        return NextResponse.json({ error: "Failed to load season episodes" }, { status: 500 });
    }
}
