import { getServerSession } from "next-auth";
import { Sparkles } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeMediaType } from "@/lib/askAiServer";
import AskAiClient from "@/components/askAi/AskAiClient";
import SignInTrigger from "@/components/trigger/SigninTrigger";
import CreateAccountTrigger from "@/components/trigger/CreateAccount";

export default async function AskAiPage() {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
        return (
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-16 sm:py-24 text-[#F5F2EB]">
                <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#14171F]/95 p-8 sm:p-10 text-center shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
                    <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center mx-auto mb-4">
                        <Sparkles className="w-6 h-6" />
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        Sign in to unlock <span className="text-[#D4AF37]">Ask AI</span>
                    </h1>
                    <p className="text-sm text-[#A19B8F] max-w-md mx-auto mt-3 leading-relaxed">
                        Sign in to your Reviewboxd account for AI-curated movie and series
                        recommendations tailored to your watch history, favourite genres, and moods.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4 mt-7">
                        <div className="px-5 py-2.5 rounded-lg bg-[#1B1F2A] border border-[#D4AF37]/50 font-bold text-sm hover:border-[#D4AF37] transition-colors">
                            <SignInTrigger />
                        </div>
                        <div className="px-5 py-2.5 rounded-lg bg-[#1B1F2A] border border-white/15 font-semibold text-sm hover:border-[#D4AF37]/50 transition-colors">
                            <CreateAccountTrigger />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const watchlistItems = await prisma.watchlist.findMany({
        where: { userId: session.user.id },
        select: { mediaId: true, mediaType: true },
    });

    const initialWatchlistKeys = watchlistItems.map(
        (item) => `${normalizeMediaType(item.mediaType)}:${item.mediaId}`
    );

    return <AskAiClient initialWatchlistKeys={initialWatchlistKeys} />;
}
