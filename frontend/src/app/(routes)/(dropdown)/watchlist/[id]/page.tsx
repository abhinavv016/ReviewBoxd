import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WatchlistClient from "@/components/watchlist/WatchlistClient";

export default async function WatchlistPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        redirect("/");
    }

    const { id } = await params;
    const decodedUsername = decodeURIComponent(id);

    const targetUser = await prisma.user.findUnique({
        where: { username: decodedUsername },
        select: { id: true },
    });

    const userId = targetUser?.id || session.user.id;

    const rows = await prisma.watchlist.findMany({
        where: { userId },
        select: {
            mediaId: true,
            title: true,
            posterPath: true,
            mediaType: true,
        },
    });

    const initialWatchlist = rows.map((row) => ({
        id: row.mediaId,
        title: row.title,
        posterPath: row.posterPath || "",
        mediaType: row.mediaType === "tv" ? ("tv" as const) : ("movie" as const),
    }));

    return <WatchlistClient initialWatchlist={initialWatchlist} />;
}
