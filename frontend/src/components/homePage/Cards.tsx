import EyeIcon from "@/icons/eyeIcon";
import Link from "next/link";
import React from "react";

interface CardProps {
    text: string;
    hoverColor: string;
    href: string;
    Icon?: React.ComponentType;
}

export default function Card({ text, hoverColor, href, Icon }: CardProps) {
    const DefaultIcon = EyeIcon;
    return (
        <Link href={href} className="block w-full h-full">
            <div
                className="group flex items-center text-sm w-full min-h-[90px] h-full bg-[#14171F]/90 border border-[#D4AF37]/15 rounded-md p-3.5 hover:[background-color:var(--hover-color)] hover:border-white/25 transition-all duration-200"
                style={{ ["--hover-color" as string]: hoverColor }}
            >
                <div className="shrink-0 mr-3">
                    {Icon ? <Icon /> : <DefaultIcon />}
                </div>
                <div className="text-[#F5F2EB] text-xs sm:text-sm leading-snug">{text}</div>
            </div>
        </Link>
    );
}