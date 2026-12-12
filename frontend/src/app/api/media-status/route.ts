import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getUserMediaStatus } from "@/lib/userMediaStatus";

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const mediaId = req.nextUrl.searchParams.get("mediaId")?.trim();
    if (!mediaId) {
        return NextResponse.json({ error: "mediaId is required" }, { status: 400 });
    }

    const status = await getUserMediaStatus(session.user.id, mediaId);
    return NextResponse.json({ status }, {
        headers: {
            "Cache-Control": "private, no-store",
        },
    });
}
