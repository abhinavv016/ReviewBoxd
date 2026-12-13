import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import {
    VerificationError,
    validateAndVerifyEmailDomain,
    validateSignupInputs,
    verifyVerificationChallenge,
} from "@/lib/emailVerification";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const inputCheck = validateSignupInputs(body);
        if (!inputCheck.ok) {
            return NextResponse.json({ message: inputCheck.error }, { status: 400 });
        }

        const { username, email, password } = inputCheck;
        const code = typeof body?.code === "string" ? body.code : "";
        const verificationToken =
            typeof body?.verificationToken === "string" ? body.verificationToken : "";

        if (!code.trim() || !verificationToken) {
            return NextResponse.json(
                { message: "Email verification code is required." },
                { status: 400 }
            );
        }

        const domainCheck = await validateAndVerifyEmailDomain(email);
        if (!domainCheck.ok) {
            return NextResponse.json({ message: domainCheck.error }, { status: 400 });
        }

        try {
            verifyVerificationChallenge({
                email: domainCheck.email,
                code,
                token: verificationToken,
            });
        } catch (verifyErr) {
            if (verifyErr instanceof VerificationError) {
                return NextResponse.json({ message: verifyErr.message }, { status: 400 });
            }
            throw verifyErr;
        }

        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: { equals: domainCheck.email, mode: "insensitive" } },
                    { username },
                ],
            },
            select: { email: true, username: true },
        });

        if (existingUser) {
            const conflictField =
                existingUser.email.toLowerCase() === domainCheck.email
                    ? "An account with this email already exists."
                    : "This username is already taken.";
            return NextResponse.json({ message: conflictField }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                username,
                email: domainCheck.email,
                password: hashedPassword,
            },
            select: {
                id: true,
                username: true,
                email: true,
                createdAt: true,
            },
        });

        return NextResponse.json(
            { message: "Email verified and account created successfully!", user },
            { status: 201 }
        );
    } catch (error: unknown) {
        console.error(error);
        const message = error instanceof Error ? error.message : "Failed to create account";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
