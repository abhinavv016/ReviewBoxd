"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import MediaActionCard, { ActionMedia } from "./MediaActionCard";
import NotUser from "./notSigninUser";
import type { UserMediaStatus } from "@/lib/userMediaStatus";

const inflightStatusRequests = new Map<string, Promise<UserMediaStatus | undefined>>();

function fetchMediaStatusDeduplicated(userId: string, mediaId: string): Promise<UserMediaStatus | undefined> {
    const key = `${userId}:${mediaId}`;
    const existing = inflightStatusRequests.get(key);
    if (existing) return existing;

    const promise = fetch(`/api/media-status?mediaId=${encodeURIComponent(mediaId)}`)
        .then(async (res) => {
            if (!res.ok) return undefined;
            const data = (await res.json()) as { status?: UserMediaStatus };
            return data.status;
        })
        .catch(() => undefined)
        .finally(() => {
            inflightStatusRequests.delete(key);
        });

    inflightStatusRequests.set(key, promise);
    return promise;
}

export default function ContentActionPanel({ media }: { media: ActionMedia }) {
    const { data: session, status: sessionStatus } = useSession();
    const [userStatus, setUserStatus] = useState<UserMediaStatus | undefined>(undefined);
    const [statusLoaded, setStatusLoaded] = useState(false);

    useEffect(() => {
        const userId = session?.user?.id;
        if (!userId) {
            setUserStatus(undefined);
            setStatusLoaded(true);
            return;
        }

        let cancelled = false;
        setStatusLoaded(false);

        void fetchMediaStatusDeduplicated(userId, media.id).then((resolved) => {
            if (!cancelled) {
                setUserStatus(resolved);
                setStatusLoaded(true);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [session?.user?.id, media.id]);

    if (sessionStatus === "loading" || (session?.user && !statusLoaded)) {
        return (
            <div
                aria-hidden="true"
                className="w-full min-h-[168px] rounded-xl border border-[#D4AF37]/20 bg-[#14171F]/80 p-4 flex flex-col justify-center gap-3"
            >
                <div className="h-9 w-full rounded-md bg-white/5 animate-pulse" />
                <div className="h-8 w-full rounded-md bg-white/5 animate-pulse" />
                <div className="h-9 w-full rounded-md bg-white/5 animate-pulse" />
            </div>
        );
    }

    if (!session?.user) {
        return <NotUser />;
    }

    return <MediaActionCard media={media} initialStatus={userStatus} />;
}
