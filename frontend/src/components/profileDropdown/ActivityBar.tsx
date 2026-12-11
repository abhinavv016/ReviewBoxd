'use client';

import UserIcon from "@/icons/UserIcon";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Activity() {
    const { data: session } = useSession();
    const pathname = usePathname();
    const username = session?.user?.username || session?.user?.email?.split("@")[0] || "user";

    const links = [
        { label: "Profile", href: `/profile/${username}` },
        { label: "Movies", href: `/movie/${username}` },
        { label: "Series", href: `/series/${username}` },
        { label: "Diary", href: `/diary/${username}` },
        { label: "Reviews", href: `/reviews/${username}` },
        { label: "Watchlist", href: `/watchlist/${username}` },
    ];

    return (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-4 sm:mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#14171F]/90 border border-[#D4AF37]/20 p-3 sm:p-4 rounded-lg shadow-md">
                <Link
                    className="flex items-center gap-2.5 text-[#F5F2EB] hover:text-[#D4AF37] transition-colors shrink-0"
                    href={`/profile/${username}`}
                >
                    <UserIcon size={22} />
                    <span className="font-bold text-sm sm:text-base">{username}</span>
                </Link>

                <nav className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar text-xs sm:text-sm font-medium py-1">
                    {links.map((link) => {
                        const isActive = pathname.startsWith(link.href);
                        return (
                            <Link
                                key={link.label}
                                className={`shrink-0 transition-colors ${
                                    isActive ? "text-[#D4AF37] font-semibold" : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                }`}
                                href={link.href}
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