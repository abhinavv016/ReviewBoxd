"use client";

import MediaActionCard, { ActionMedia } from "./MediaActionCard";
import type { UserMediaStatus } from "@/lib/userMediaStatus";

interface WatchSeriesProps {
    media: ActionMedia;
    initialStatus?: UserMediaStatus;
}

export default function WatchedSeries({ media, initialStatus }: WatchSeriesProps) {
    return <MediaActionCard media={media} initialStatus={initialStatus} />;
}
