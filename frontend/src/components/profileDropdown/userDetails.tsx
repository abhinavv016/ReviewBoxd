"use client"
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function UserDetails() {
    const { data: session } = useSession();
    const [open, setOpen] = useState(false);
    const router = useRouter()

    if (!session?.user) return null;
    const username = session.user.username || session.user.email?.split("@")[0];

    const menuItems: { label: string; path: string | null }[] = [
        { label: "Home", path: "/" },
        { label: "Profile", path: `/profile/${username}` },
        { label: "Movies", path: `/movie/${username}` },
        { label: "Series", path: `/series/${username}` },
        { label: "Diary", path: `/diary/${username}` },
        { label: "Reviews", path: `/reviews/${username}` },
        { label: "Watchlist", path: `/watchlist/${username}` },
        { label: "Franchises", path: `/franchises` },
        { label: "Watch Calendar", path: `/calendar` },
    ];

    const handleNavigation = (path: string | null) => {
        if (path) router.push(path);
    };

    return (
        <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
        >
            <button className="text-[#F5F2EB] hover:text-[#D4AF37] font-semibold cursor-pointer transition-colors">
                {username}
            </button>
            {open && (
                <div className="absolute right-0 w-48 bg-[#14171F] border border-[#D4AF37]/20 rounded-lg shadow-2xl text-[#F5F2EB] z-50 overflow-hidden">
                    <ul className="flex flex-col font-light">
                        {menuItems.map((item) => (
                            <li
                                key={item.label}
                                className="px-4 py-1.5 hover:bg-[#1E2330] hover:text-[#D4AF37] cursor-pointer transition-colors"
                                onClick={() => handleNavigation(item.path)}
                            >
                                {item.label}
                            </li>
                        ))}

                        <li
                            onClick={() => signOut({ callbackUrl: "/" })}
                            className="px-4 py-2 border-t border-white/10 hover:bg-[#7F1D1D] cursor-pointer transition-colors"
                        >
                            Logout
                        </li>
                    </ul>
                </div>
            )}
        </div>
    )
}