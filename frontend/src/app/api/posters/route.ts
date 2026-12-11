import { NextResponse } from "next/server";

export async function GET() {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    try {
        const res = await fetch(`${backendUrl}/posters`, {
            next: { revalidate: 1800 },
        });
        if (!res.ok) {
            return NextResponse.json([], { status: 200 });
        }
        const posters = await res.json();
        return NextResponse.json(Array.isArray(posters) ? posters : [], {
            headers: {
                "Cache-Control": "public, max-age=1800, stale-while-revalidate=3600",
            },
        });
    } catch {
        return NextResponse.json([], { status: 200 });
    }
}
