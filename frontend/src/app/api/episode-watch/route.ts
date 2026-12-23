import { authOptions } from "@/lib/auth";
import { getEpisodeWatchSummary, syncSeriesEpisodeWatches } from "@/lib/episodeWatch";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const tvId = req.nextUrl.searchParams.get("tvId")?.trim();
    if (!tvId || !/^\d+$/.test(tvId)) {
        return NextResponse.json({ error: "Invalid tvId" }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json(
            { watchedKeys: [], bySeason: {}, totalWatched: 0 },
            { headers: { "Cache-Control": "no-store" } }
        );
    }

    try {
        const summary = await getEpisodeWatchSummary(session.user.id, tvId);
        return NextResponse.json(summary, {
            headers: { "Cache-Control": "no-store" },
        });
    } catch (err) {
        console.error("Failed fetching episode watch status:", err);
        return NextResponse.json(
            { error: "Failed to fetch episode watch status" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    let body: {
        action?: unknown;
        tvId?: unknown;
        seasonNumber?: unknown;
        episodeNumber?: unknown;
        episodes?: unknown;
        watched?: unknown;
        seasons?: unknown;
    };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const action = typeof body.action === "string" ? body.action : "";
    const tvId = typeof body.tvId === "string" ? body.tvId.trim() : String(body.tvId ?? "").trim();

    if (!tvId || !/^\d+$/.test(tvId)) {
        return NextResponse.json({ error: "Invalid tvId" }, { status: 400 });
    }

    const userId = session.user.id;

    try {
        switch (action) {
            case "toggleEpisode": {
                const seasonNumber = Number(body.seasonNumber);
                const episodeNumber = Number(body.episodeNumber);

                if (!Number.isInteger(seasonNumber) || seasonNumber < 0) {
                    return NextResponse.json({ error: "Invalid seasonNumber" }, { status: 400 });
                }
                if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
                    return NextResponse.json({ error: "Invalid episodeNumber" }, { status: 400 });
                }

                const existing = await prisma.episodeWatch.findUnique({
                    where: {
                        userId_tvId_seasonNumber_episodeNumber: {
                            userId,
                            tvId,
                            seasonNumber,
                            episodeNumber,
                        },
                    },
                    select: { id: true },
                });

                let watched: boolean;
                if (existing) {
                    await prisma.episodeWatch.delete({ where: { id: existing.id } });
                    watched = false;
                } else {
                    await prisma.episodeWatch.create({
                        data: { userId, tvId, seasonNumber, episodeNumber },
                    });
                    watched = true;
                }

                const summary = await getEpisodeWatchSummary(userId, tvId);
                return NextResponse.json({ watched, ...summary });
            }

            case "setSeason": {
                const seasonNumber = Number(body.seasonNumber);
                const watched = Boolean(body.watched);
                const episodes = Array.isArray(body.episodes)
                    ? Array.from(
                          new Set(
                              body.episodes
                                  .map((e) => Number(e))
                                  .filter((e) => Number.isInteger(e) && e >= 1 && e <= 2000)
                          )
                      )
                    : [];

                if (!Number.isInteger(seasonNumber) || seasonNumber < 0) {
                    return NextResponse.json({ error: "Invalid seasonNumber" }, { status: 400 });
                }

                if (!watched) {
                    await prisma.episodeWatch.deleteMany({
                        where: { userId, tvId, seasonNumber },
                    });
                } else if (episodes.length > 0) {
                    await prisma.episodeWatch.createMany({
                        data: episodes.map((episodeNumber) => ({
                            userId,
                            tvId,
                            seasonNumber,
                            episodeNumber,
                        })),
                        skipDuplicates: true,
                    });
                }

                const summary = await getEpisodeWatchSummary(userId, tvId);
                return NextResponse.json({ watched, ...summary });
            }

            case "setSeries": {
                const watched = Boolean(body.watched);
                const seasons = Array.isArray(body.seasons)
                    ? body.seasons.filter(
                          (s): s is { season_number: number; episode_count: number } =>
                              typeof s?.season_number === "number" &&
                              typeof s?.episode_count === "number"
                      )
                    : undefined;

                await syncSeriesEpisodeWatches(userId, tvId, watched, seasons);
                const summary = await getEpisodeWatchSummary(userId, tvId);
                return NextResponse.json({ watched, ...summary });
            }

            default:
                return NextResponse.json({ error: "Invalid action" }, { status: 400 });
        }
    } catch (err) {
        console.error("Failed updating episode watch status:", err);
        return NextResponse.json(
            { error: "Failed to update episode watch status" },
            { status: 500 }
        );
    }
}
