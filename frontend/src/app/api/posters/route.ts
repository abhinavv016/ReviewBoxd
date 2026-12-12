import { NextResponse } from "next/server";

export async function GET() {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    try {
        const res = await fetch(`${backendUrl}/posters`, {
            next: { revalidate: 21600, tags: ["tmdb", "tmdb-posters"] },
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) {
            return NextResponse.json([], { status: 200 });
        }
        const posters = await res.json();
        return NextResponse.json(Array.isArray(posters) ? posters : [], {
            headers: {
                "Cache-Control": "public, max-age=21600, stale-while-revalidate=43200",
            },
        });
    } catch {
        return NextResponse.json([], { status: 200 });
    }
}
