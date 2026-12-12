import { getServerSession } from "next-auth";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
    const adminSecret = process.env.CACHE_INVALIDATE_SECRET;
    const providedSecret = req.headers.get("x-cache-secret");
    const session = await getServerSession(authOptions);

    const authorizedBySecret = Boolean(adminSecret && providedSecret === adminSecret);
    const authorizedBySession = Boolean(session?.user?.id);

    if (!authorizedBySecret && !authorizedBySession) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as {
        tags?: string[];
        backendPrefix?: string;
        includeProxy?: boolean;
    };

    const tags = Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : ["tmdb"];
    for (const tag of tags) {
        if (typeof tag === "string" && tag.trim()) {
            revalidateTag(tag.trim());
        }
    }

    let backendResult: unknown = null;
    if (body.backendPrefix !== undefined || body.includeProxy) {
        const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
        try {
            const res = await fetch(`${backendUrl}/api/cache/invalidate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prefix: body.backendPrefix,
                    includeProxy: Boolean(body.includeProxy),
                }),
                signal: AbortSignal.timeout(5000),
            });
            backendResult = await res.json().catch(() => null);
        } catch {
            backendResult = null;
        }
    }

    return NextResponse.json({
        success: true,
        revalidatedTags: tags,
        backend: backendResult,
    });
}
