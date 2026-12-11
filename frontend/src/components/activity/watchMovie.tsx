"use client";

import MediaActionCard, { ActionMedia } from "./MediaActionCard";
import type { UserMediaStatus } from "@/lib/userMediaStatus";

interface WatchMovieProps {
    media: ActionMedia;
    initialStatus?: UserMediaStatus;
}

export default function WatchedMovie({ media, initialStatus }: WatchMovieProps) {
    return <MediaActionCard media={media} initialStatus={initialStatus} />;
}
