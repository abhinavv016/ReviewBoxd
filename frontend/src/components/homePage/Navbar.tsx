"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import CreateAccountTrigger from "@/components/trigger/CreateAccount";
import SignInTrigger from "@/components/trigger/SigninTrigger";
import SearchBar from "@/components/search/searchBar";
import UserDetails from "../profileDropdown/userDetails";
import { CinemaInlinePulse } from "../ui/CinemaLoader";
import {
    NavbarThemeLogoAccent,
    NavbarWinterLights,
    useSiteTheme,
} from "../theme/WinterEffects";
import { usePathname } from "next/navigation";
import { Menu, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function Navbar() {
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const siteTheme = useSiteTheme();

    const closeMobileMenu = () => setMobileOpen(false);

    const isContentHero = /^\/content\/(movie|tv)\/\d+\/?$/.test(pathname);
    const isTransparent = !scrolled && !mobileOpen;

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 36);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const username = session?.user?.username || session?.user?.email?.split("@")[0];

    return (
        <header
            className={`${
                isContentHero ? "fixed inset-x-0" : "sticky"
            } top-0 z-50 w-full text-[#F5F2EB] transition-all duration-300 ${
                isTransparent
                    ? "bg-gradient-to-b from-[#0A0B0F]/65 via-[#0A0B0F]/25 to-transparent border-b border-transparent"
                    : "bg-[#0A0B0F]/55 backdrop-blur-md border-b border-[#D4AF37]/20 shadow-[0_4px_24px_rgba(0,0,0,0.35)]"
            }`}
        >
            <div className={`max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between ${isTransparent ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]" : ""}`}>
                {/* Logo */}
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 sm:gap-2.5 font-bold text-2xl sm:text-3xl md:text-4xl text-[#F5F2EB] tracking-tight hover:text-[#D4AF37] transition-colors"
                    onClick={closeMobileMenu}
                >
                    <span className="relative inline-flex shrink-0">
                        <Image
                            src="/logo.svg"
                            alt="Reviewboxd logo"
                            width={36}
                            height={36}
                            priority
                            unoptimized
                            className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 shrink-0 rounded-lg shadow-[0_2px_10px_rgba(212,175,55,0.25)]"
                        />
                        <NavbarThemeLogoAccent theme={siteTheme} />
                    </span>
                    <span>
                        Review<span className="text-[#D4AF37]">boxd</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex font-semibold items-center gap-6 lg:gap-8 text-sm lg:text-base text-[#F5F2EB]">
                    {status === "loading" ? (
                        <CinemaInlinePulse />
                    ) : session?.user ? (
                        <UserDetails />
                    ) : (
                        <div className="flex items-center gap-5">
                            <SignInTrigger />
                            <CreateAccountTrigger />
                        </div>
                    )}

                    <Link
                        className={`transition-colors ${
                            pathname === "/movies" ? "text-[#D4AF37]" : "text-[#F5F2EB] hover:text-[#D4AF37]"
                        }`}
                        href="/movies"
                    >
                        Movies
                    </Link>
                    <Link
                        className={`transition-colors ${
                            pathname === "/series" ? "text-[#D4AF37]" : "text-[#F5F2EB] hover:text-[#D4AF37]"
                        }`}
                        href="/series"
                    >
                        Series
                    </Link>
                    <Link
                        className={`inline-flex items-center gap-1.5 transition-colors ${
                            pathname === "/ask-ai" ? "text-[#D4AF37]" : "text-[#F5F2EB] hover:text-[#D4AF37]"
                        }`}
                        href="/ask-ai"
                    >
                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                        <span>Ask AI</span>
                    </Link>
                    <SearchBar />
                </nav>

                {/* Mobile Menu Toggle Button */}
                <button
                    type="button"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle Navigation Menu"
                    className="md:hidden p-2 text-[#F5F2EB]/90 hover:text-[#D4AF37] hover:bg-white/10 rounded-lg transition-colors"
                >
                    {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {/* Mobile Navigation Drawer / Dropdown */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        className="md:hidden overflow-hidden bg-[#10131B]/95 border-b border-[#D4AF37]/20 px-4 pt-3 pb-6 text-[#F5F2EB] shadow-2xl"
                    >
                        {/* Search on mobile */}
                        <div className="mb-4">
                            <SearchBar
                                className="w-full px-3.5 py-2.5 bg-[#1B1F2A] border border-[#D4AF37]/25 rounded-lg text-[#F5F2EB] placeholder-[#7B776E] text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                                onSearch={closeMobileMenu}
                            />
                        </div>

                        {/* Mobile Links */}
                        <div className="flex flex-col gap-3 text-base font-medium">
                            <Link
                                href="/movies"
                                onClick={closeMobileMenu}
                                className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                            >
                                Movies
                            </Link>
                            <Link
                                href="/series"
                                onClick={closeMobileMenu}
                                className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                            >
                                Series
                            </Link>
                            <Link
                                href="/ask-ai"
                                onClick={closeMobileMenu}
                                className={`inline-flex items-center gap-2 px-3 py-2 rounded-md hover:bg-white/10 transition-colors ${
                                    pathname === "/ask-ai" ? "text-[#D4AF37]" : ""
                                }`}
                            >
                                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                                <span>Ask AI</span>
                            </Link>

                            <div className="h-px w-full bg-[#D4AF37]/20 my-1"></div>

                            {status === "loading" ? (
                                <div className="py-2 px-3">
                                    <CinemaInlinePulse />
                                </div>
                            ) : session?.user ? (
                                <div className="flex flex-col gap-2">
                                    <div className="text-xs uppercase tracking-wider text-[#A19B8F] px-3 pt-1">
                                        Account ({username})
                                    </div>
                                    <Link
                                        href={`/profile/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Profile
                                    </Link>
                                    <Link
                                        href={`/movie/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Watched Movies
                                    </Link>
                                    <Link
                                        href={`/series/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Watched Series
                                    </Link>
                                    <Link
                                        href={`/diary/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Diary
                                    </Link>
                                    <Link
                                        href={`/reviews/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Reviews
                                    </Link>
                                    <Link
                                        href={`/watchlist/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Watchlist
                                    </Link>
                                    <Link
                                        href="/franchises"
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Franchises
                                    </Link>
                                    <Link
                                        href="/calendar"
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Watch Calendar
                                    </Link>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            closeMobileMenu();
                                            signOut({ callbackUrl: "/" });
                                        }}
                                        className="text-left px-3 py-2 mt-1 rounded-md text-red-400 hover:bg-red-500/10 transition-colors"
                                    >
                                        Sign Out
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2 pt-1">
                                    <div className="px-3 py-2">
                                        <SignInTrigger />
                                    </div>
                                    <div className="px-3 py-2">
                                        <CreateAccountTrigger />
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Ambient seasonal lights / icicles / trim along navbar edge */}
            {siteTheme !== "default" && <NavbarWinterLights theme={siteTheme} />}
        </header>
    );
}