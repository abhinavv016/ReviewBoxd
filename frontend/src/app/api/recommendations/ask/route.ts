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
            prompt?: string;
            refreshVariation?: number;
        };

        const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
        if (!prompt) {
            return NextResponse.json(
                { success: false, error: "Please enter a prompt to ask AI." },
                { status: 400 }
            );
        }

        const { excludeIds } = await getUserExclusions(session.user.id);

        const backendRes = await axios.post(
            `${BACKEND_URL}/api/recommendations/ask`,
            {
                prompt,
                excludeIds,
                refreshVariation: Number(body.refreshVariation) || 0,
            },
            { timeout: 50000 }
        );

        return NextResponse.json({
            success: true,
            recommendations: backendRes.data?.recommendations || [],
            interpretedFilters: backendRes.data?.interpretedFilters || null,
        });
    } catch (err) {
        return handleBackendAxiosError(err, "Failed to generate AI recommendations");
    }
}
