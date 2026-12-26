import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getWatchCalendarData } from "@/lib/watchCalendar";
import WatchCalendarClient from "@/components/calendar/WatchCalendarClient";

export const dynamic = "force-dynamic";

export default async function WatchCalendarPage() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return (
            <div className="max-w-xl mx-auto px-4 py-20 text-center text-[#F5F2EB]">
                <h1 className="text-2xl sm:text-3xl font-extrabold">Watch Calendar</h1>
                <p className="text-sm text-[#A19B8F] mt-2">
                    Sign in to view every movie and TV episode you&apos;ve watched by date.
                </p>
                <Link
                    href="/api/auth/signin"
                    className="inline-block mt-6 px-5 py-2.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] text-sm font-bold transition-colors"
                >
                    Sign In
                </Link>
            </div>
        );
    }

    const data = await getWatchCalendarData(session.user.id);
    const username =
        session.user.username || session.user.email?.split("@")[0] || "User";

    return <WatchCalendarClient data={data} username={username} />;
}
