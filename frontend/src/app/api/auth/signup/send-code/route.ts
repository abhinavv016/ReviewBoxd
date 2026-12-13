import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
    EmailConfigError,
    createVerificationChallenge,
    sendVerificationEmail,
    validateAndVerifyEmailDomain,
    validateSignupInputs,
} from "@/lib/emailVerification";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const inputCheck = validateSignupInputs(body);
        if (!inputCheck.ok) {
            return NextResponse.json({ message: inputCheck.error }, { status: 400 });
        }

        const { username, email } = inputCheck;

        const domainCheck = await validateAndVerifyEmailDomain(email);
        if (!domainCheck.ok) {
            return NextResponse.json({ message: domainCheck.error }, { status: 400 });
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

        const { code, token, expiresInSeconds } = createVerificationChallenge(domainCheck.email);
        await sendVerificationEmail(domainCheck.email, code);

        return NextResponse.json({
            message: `Verification code sent to ${domainCheck.email}.`,
            verificationToken: token,
            expiresInSeconds,
        });
    } catch (error: unknown) {
        if (error instanceof EmailConfigError) {
            return NextResponse.json({ error: error.message }, { status: 503 });
        }
        console.error("Failed to send signup verification code:", error);
        const message =
            error instanceof Error ? error.message : "Failed to send verification code.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
