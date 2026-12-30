import { AuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

function sanitizeUsernameBase(email: string): string {
    const raw = (email.split("@")[0] || "user").replace(/[^a-zA-Z0-9_.-]/g, "");
    const trimmed = raw.slice(0, 24);
    if (trimmed.length >= 3) return trimmed;
    return `${trimmed || "user"}_${Math.floor(100 + Math.random() * 900)}`.slice(0, 24);
}

async function generateUniqueUsername(email: string): Promise<string> {
    const base = sanitizeUsernameBase(email);
    const existsBase = await prisma.user.findUnique({
        where: { username: base },
        select: { id: true },
    });
    if (!existsBase) return base;

    for (let i = 0; i < 10; i++) {
        const suffix = `_${Math.floor(1000 + Math.random() * 9000)}`;
        const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;
        const exists = await prisma.user.findUnique({
            where: { username: candidate },
            select: { id: true },
        });
        if (!exists) return candidate;
    }

    return `user_${Date.now()}`.slice(0, 30);
}

export const authOptions: AuthOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            authorization: {
                params: {
                    prompt: "select_account",
                },
            },
        }),

        CredentialsProvider({
            name: "Credentials",
            credentials: {
                username: { label: "Username", type: "text" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.username || !credentials.password) {
                    throw new Error("Missing credentials");
                }

                const user = await prisma.user.findUnique({
                    where: { username: credentials.username },
                });

                if (!user) {
                    throw new Error("No user found with this username");
                }

                if (!user.password) {
                    throw new Error("This account uses Google Sign-In. Please continue with Google.");
                }

                const isValid = await bcrypt.compare(
                    credentials.password,
                    user.password
                );
                if (!isValid) {
                    throw new Error("Invalid password");
                }

                return {
                    id: user.id,
                    name: user.username,
                    email: user.email,
                };
            },
        }),
    ],

    secret: process.env.NEXTAUTH_SECRET,

    session: {
        strategy: "jwt",
        maxAge: 7 * 24 * 60 * 60,
        updateAge: 7 * 24 * 60 * 60,
    },

    callbacks: {
        async signIn({ user, account }) {
            if (account?.provider === "google") {
                const email = user.email?.trim().toLowerCase();
                if (!email) {
                    console.error("[NextAuth][signIn] Google account returned no email");
                    return false;
                }

                try {
                    const existing = await prisma.user.findFirst({
                        where: { email: { equals: email, mode: "insensitive" } },
                        select: { id: true },
                    });

                    if (!existing) {
                        const username = await generateUniqueUsername(email);
                        await prisma.user.create({
                            data: {
                                email,
                                username,
                            },
                        });
                    }
                } catch (err) {
                    console.error("[NextAuth][signIn] Failed to sync Google user:", err);
                    return false;
                }
            }
            return true;
        },

        async jwt({ token, user }) {
            if (user?.email) {
                const email = user.email.trim().toLowerCase();
                const dbUser = await prisma.user.findFirst({
                    where: { email: { equals: email, mode: "insensitive" } },
                    select: { id: true, username: true },
                });

                token.id = dbUser?.id ?? user.id;
                token.username = dbUser?.username ?? dbUser?.id.toString();
            }
            return token;
        },

        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id as string;
                session.user.username = token.username as string;
            }
            return session;
        },
    },
};