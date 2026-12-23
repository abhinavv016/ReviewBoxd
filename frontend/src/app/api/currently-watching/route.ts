import { authOptions } from "@/lib/auth";
import { getCurrentlyWatching } from "@/lib/currentlyWatching";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json(
            { items: [] },
            { headers: { "Cache-Control": "no-store" } }
        );
    }

    try {
        const items = await getCurrentlyWatching(session.user.id);
        return NextResponse.json(
            { items },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (err) {
        console.error("Failed fetching currently watching:", err);
        return NextResponse.json(
            { error: "Failed to fetch currently watching" },
            { status: 500 }
        );
    }
}
