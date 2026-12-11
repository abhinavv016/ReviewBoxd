import axios from "axios";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { BACKEND_URL, getUserExclusions, handleBackendAxiosError } from "@/lib/askAiServer";

export async function POST(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    try {
        const body = (await req.json()) as {
            movieGenreIds?: number[];
            tvGenreIds?: number[];
            selectedGenreNames?: string[];
            mediaType?: "all" | "movie" | "tv";
            refreshVariation?: number;
        };

        const movieGenreIds = Array.isArray(body.movieGenreIds)
            ? body.movieGenreIds.map(Number).filter(Number.isFinite)
            : [];
        const tvGenreIds = Array.isArray(body.tvGenreIds)
            ? body.tvGenreIds.map(Number).filter(Number.isFinite)
            : [];
        const selectedGenreNames = Array.isArray(body.selectedGenreNames)
            ? body.selectedGenreNames.map(String)
            : [];

        if (movieGenreIds.length === 0 && tvGenreIds.length === 0) {
            return NextResponse.json(
                { success: false, error: "Please select at least one genre." },
                { status: 400 }
            );
        }

        const { excludeIds } = await getUserExclusions(session.user.id);

        const backendRes = await axios.post(
            `${BACKEND_URL}/api/recommendations/genre`,
            {
                movieGenreIds,
                tvGenreIds,
                selectedGenreNames,
                mediaType: body.mediaType || "all",
                excludeIds,
                refreshVariation: Number(body.refreshVariation) || 0,
            },
            { timeout: 45000 }
        );

        return NextResponse.json({
            success: true,
            recommendations: backendRes.data?.recommendations || [],
        });
    } catch (err) {
        return handleBackendAxiosError(err, "Failed to generate genre recommendations");
    }
}
