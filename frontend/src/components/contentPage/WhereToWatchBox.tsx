import Image from "next/image";
import Link from "next/link";
import { Ticket, Tv } from "lucide-react";

export interface WatchProviderItem {
    provider_id: number;
    provider_name: string;
    logo_path: string | null;
}

export interface WatchAvailability {
    region: string | null;
    link: string | null;
    streaming: WatchProviderItem[];
    rent: WatchProviderItem[];
    isTheatrical: boolean;
}

interface WhereToWatchBoxProps {
    mediaType: "movie" | "tv";
    watchAvailability?: WatchAvailability | null;
    networks?: { id?: number; name: string; logo_path?: string | null }[];
    status?: string | null;
    releaseDate?: string | null;
}

function ProviderLogoList({
    providers,
    link,
}: {
    providers: WatchProviderItem[];
    link?: string | null;
}) {
    return (
        <div className="flex flex-col gap-2">
            {providers.slice(0, 5).map((provider) => {
                const logoSrc = provider.logo_path
                    ? `https://image.tmdb.org/t/p/w92${provider.logo_path}`
                    : null;
                const inner = (
                    <div className="flex items-center gap-2.5 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#D4AF37]/50 px-2.5 py-2 transition-colors">
                        {logoSrc ? (
                            <div className="relative w-8 h-8 shrink-0 rounded-md overflow-hidden border border-white/10 bg-[#1B1F2A]">
                                <Image
                                    src={logoSrc}
                                    alt={`${provider.provider_name} logo`}
                                    fill
                                    unoptimized
                                    sizes="32px"
                                    className="object-cover"
                                />
                            </div>
                        ) : (
                            <div className="w-8 h-8 shrink-0 rounded-md bg-[#1B1F2A] flex items-center justify-center text-[#D4AF37]">
                                <Tv size={15} />
                            </div>
                        )}
                        <span className="text-xs font-semibold text-[#F5F2EB] truncate">
                            {provider.provider_name}
                        </span>
                    </div>
                );

                if (link) {
                    return (
                        <a
                            key={provider.provider_id}
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {inner}
                        </a>
                    );
                }
                return <div key={provider.provider_id}>{inner}</div>;
            })}
        </div>
    );
}

export default function WhereToWatchBox({
    mediaType,
    watchAvailability,
    networks = [],
    status,
    releaseDate,
}: WhereToWatchBoxProps) {
    const streaming = watchAvailability?.streaming || [];
    const rent = watchAvailability?.rent || [];
    const link = watchAvailability?.link || null;
    const isTheatrical = Boolean(watchAvailability?.isTheatrical);
    const region = watchAvailability?.region || null;

    const today = new Date().toISOString().slice(0, 10);
    const isFutureRelease = Boolean(releaseDate && releaseDate > today);

    // Determine what to display
    const hasStreaming = streaming.length > 0;
    const hasRent = rent.length > 0;
    const hasNetworks = mediaType === "tv" && networks.length > 0;

    let heading = "Where to Watch";
    if (hasStreaming) {
        heading = mediaType === "movie" ? "Stream on OTT" : "Stream On";
    } else if (mediaType === "movie" && isTheatrical && !hasRent) {
        heading = isFutureRelease ? "Coming to Theatres" : "Now Showing";
    } else if (mediaType === "movie" && !hasRent && isFutureRelease) {
        heading = "Release Status";
    } else if (hasRent) {
        heading = "Rent / Buy On";
    } else if (hasNetworks) {
        heading = "Network";
    }

    // Don't render empty box if nothing meaningful is available
    if (!hasStreaming && !hasRent && !hasNetworks && !(mediaType === "movie" && (isTheatrical || isFutureRelease))) {
        return null;
    }

    return (
        <div className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#14171F]/90 p-3 shadow-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {heading}
                </span>
                {region && (hasStreaming || hasRent) && (
                    <span className="rounded bg-white/5 border border-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#A19B8F]">
                        {region}
                    </span>
                )}
            </div>

            {hasStreaming ? (
                <ProviderLogoList providers={streaming} link={link} />
            ) : mediaType === "movie" && isTheatrical && !hasRent ? (
                <div className="flex items-center gap-2.5 rounded-md bg-[#D4AF37]/12 border border-[#D4AF37]/40 px-3 py-2.5">
                    <Ticket size={16} className="text-[#D4AF37] shrink-0" />
                    <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-[#F5F2EB]">
                            In Theatres
                        </span>
                        <span className="text-[10px] text-[#A19B8F]">
                            {isFutureRelease
                                ? `Releasing ${releaseDate}`
                                : status === "Released"
                                  ? "Theatrical Release"
                                  : status || "Check local cinemas"}
                        </span>
                    </div>
                </div>
            ) : hasRent ? (
                <ProviderLogoList providers={rent} link={link} />
            ) : hasNetworks ? (
                <div className="flex flex-col gap-2">
                    {networks.map((net, idx) => {
                        const netLogo = net.logo_path
                            ? `https://image.tmdb.org/t/p/w154${net.logo_path}`
                            : null;
                        const content = (
                            <div className="flex items-center gap-2.5 rounded-lg bg-[#0E1118] border border-white/10 hover:border-[#D4AF37]/50 px-2.5 py-2 transition-colors">
                                {netLogo ? (
                                    <div className="relative w-12 h-7 shrink-0 rounded bg-white/95 px-1.5 py-1 flex items-center justify-center overflow-hidden">
                                        <Image
                                            src={netLogo}
                                            alt={`${net.name} logo`}
                                            fill
                                            unoptimized
                                            sizes="48px"
                                            className="object-contain p-0.5"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-8 h-8 shrink-0 rounded-md bg-[#1B1F2A] flex items-center justify-center text-[#D4AF37]">
                                        <Tv size={14} />
                                    </div>
                                )}
                                <span className="text-xs font-semibold text-[#F5F2EB] truncate">
                                    {net.name}
                                </span>
                            </div>
                        );

                        return net.id ? (
                            <Link
                                key={`${net.id}-${idx}`}
                                href={`/network/${net.id}`}
                                prefetch={false}
                            >
                                {content}
                            </Link>
                        ) : (
                            <div key={`${net.name}-${idx}`}>{content}</div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex items-center gap-2 rounded-md bg-[#0E1118] border border-white/10 px-3 py-2 text-xs text-[#A19B8F]">
                    <Ticket size={14} className="text-[#D4AF37] shrink-0" />
                    <span>{status || "Coming Soon"}</span>
                </div>
            )}
        </div>
    );
}
