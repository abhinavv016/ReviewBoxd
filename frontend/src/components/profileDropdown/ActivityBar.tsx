'use client';

import UserIcon from "@/icons/UserIcon";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface ActivityProps {
    variant?: "compact" | "profile";
    profileUsername?: string;
}

export default function Activity({ variant = "compact", profileUsername }: ActivityProps) {
    const { data: session } = useSession();
    const pathname = usePathname();
    const username =
        profileUsername ||
        session?.user?.username ||
        session?.user?.email?.split("@")[0] ||
        "user";

    const links = [
        { label: "Profile", href: `/profile/${username}` },
        { label: "Movies", href: `/movie/${username}` },
        { label: "Series", href: `/series/${username}` },
        { label: "Diary", href: `/diary/${username}` },
        { label: "Reviews", href: `/reviews/${username}` },
        { label: "Watchlist", href: `/watchlist/${username}` },
        { label: "Franchises", href: "/franchises" },
        { label: "Calendar", href: "/calendar" },
    ];

    return (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-4 sm:mt-6">
            <div
                className={`flex flex-col sm:flex-row sm:items-center ${
                    variant === "profile" ? "justify-center" : "justify-between"
                } gap-2 sm:gap-4 bg-[#14171F]/85 border border-white/10 px-4 sm:px-6 rounded-md shadow-md`}
            >
                {variant === "compact" && (
                    <Link
                        className="flex items-center gap-2.5 text-[#F5F2EB] hover:text-[#D4AF37] transition-colors shrink-0 pt-2.5 sm:py-2.5"
                        href={`/profile/${username}`}
                        prefetch={false}
                    >
                        <UserIcon size={20} />
                        <span className="font-bold text-sm">{username}</span>
                    </Link>
                )}

                <nav
                    className={`flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar text-xs sm:text-sm font-medium ${
                        variant === "profile" ? "justify-start sm:justify-center w-full" : ""
                    }`}
                >
                    {links.map((link) => {
                        const isActive = pathname.startsWith(link.href);
                        return (
                            <Link
                                key={link.label}
                                className={`shrink-0 py-3 border-b-2 transition-colors ${
                                    isActive
                                        ? "text-[#F5F2EB] font-semibold border-[#D4AF37]"
                                        : "text-[#A19B8F] hover:text-[#F5F2EB] border-transparent"
                                }`}
                                href={link.href}
                                prefetch={false}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </div>
    );
}
