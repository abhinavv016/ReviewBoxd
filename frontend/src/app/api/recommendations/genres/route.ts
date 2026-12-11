import axios from "axios";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { BACKEND_URL, handleBackendAxiosError } from "@/lib/askAiServer";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    try {
        const backendRes = await axios.get(`${BACKEND_URL}/api/recommendations/genres`, {
            timeout: 15000,
        });
        return NextResponse.json({
            success: true,
            genres: backendRes.data?.genres || { movie: [], tv: [] },
        });
    } catch (err) {
        return handleBackendAxiosError(err, "Failed to fetch TMDB genres");
    }
}
