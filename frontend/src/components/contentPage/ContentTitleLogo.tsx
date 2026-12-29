"use client";

import Image from "next/image";
import { useState } from "react";
import { getTmdbImageUrl } from "@/lib/tmdbImage";

interface ContentTitleLogoProps {
    title: string;
    logoPath?: string | null;
}

export default function ContentTitleLogo({ title, logoPath }: ContentTitleLogoProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    const logoUrl = logoPath
        ? logoPath.toLowerCase().endsWith(".svg")
            ? `https://image.tmdb.org/t/p/original${logoPath.startsWith("/") ? logoPath : `/${logoPath}`}`
            : getTmdbImageUrl(logoPath, "w500")
        : null;

    if (logoUrl && failedUrl !== logoUrl) {
        return (
            <h1 className="flex items-center">
                <span className="sr-only">{title}</span>
                <Image
                    src={logoUrl}
                    alt={title}
                    width={500}
                    height={200}
                    priority
                    unoptimized
                    onError={() => setFailedUrl(logoUrl)}
                    style={{ width: "auto", height: "auto" }}
                    className="block max-h-16 sm:max-h-20 md:max-h-24 lg:max-h-28 max-w-[min(100%,460px)] object-contain drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] select-none"
                />
            </h1>
        );
    }

    return (
        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F5F2EB] leading-tight">
            {title}
        </h1>
    );
}
