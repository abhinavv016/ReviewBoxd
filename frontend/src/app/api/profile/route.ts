import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

function cleanOptionalText(value: unknown, maxLen: number): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLen);
}

function normalizeWebsite(value: unknown): string | null {
    const raw = cleanOptionalText(value, 250);
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://${raw}`;
}

function normalizeXHandle(value: unknown): string | null {
    const raw = cleanOptionalText(value, 60);
    if (!raw) return null;
    const stripped = raw
        .replace(/^https?:\/\/(www\.)?(x\.com|twitter\.com)\//i, "")
        .replace(/^@+/, "")
        .replace(/\s+/g, "");
    return stripped || null;
}

function validateProfileImage(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("data:image/")) {
        if (trimmed.length > 2_000_000) {
            throw new Error("Profile image is too large (max ~1.5 MB)");
        }
        return trimmed;
    }
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed.slice(0, 500);
    }
    throw new Error("Profile picture must be an uploaded image or http(s) URL");
}

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
            xHandle: true,
            bio: true,
            website: true,
            profileImage: true,
        },
    });

    if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
}

export async function PUT(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not Authenticated" }, { status: 401 });
    }

    try {
        const body = await req.json();

        const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
            return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
        }

        const existingEmailOwner = await prisma.user.findUnique({
            where: { email: rawEmail },
            select: { id: true },
        });
        if (existingEmailOwner && existingEmailOwner.id !== session.user.id) {
            return NextResponse.json(
                { error: "This email is already associated with another account" },
                { status: 409 }
            );
        }

        const profileImage = validateProfileImage(body.profileImage);

        const updated = await prisma.user.update({
            where: { id: session.user.id },
            data: {
                firstName: cleanOptionalText(body.firstName, 60),
                lastName: cleanOptionalText(body.lastName, 60),
                email: rawEmail,
                xHandle: normalizeXHandle(body.xHandle),
                bio: cleanOptionalText(body.bio, 500),
                website: normalizeWebsite(body.website),
                profileImage,
            },
            select: {
                id: true,
                username: true,
                email: true,
                firstName: true,
                lastName: true,
                xHandle: true,
                bio: true,
                website: true,
                profileImage: true,
            },
        });

        return NextResponse.json({ user: updated });
    } catch (err) {
        console.error("Failed updating profile:", err);
        const message = err instanceof Error ? err.message : "Failed to save changes";
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
