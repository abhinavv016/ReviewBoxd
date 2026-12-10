"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import CreateAccountTrigger from "@/components/trigger/CreateAccount";
import SignInTrigger from "@/components/trigger/SigninTrigger";
import SearchBar from "@/components/search/searchBar";
import UserDetails from "../profileDropdown/userDetails";
import { Spinner } from "../ui/shadcn-io/spinner";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function Navbar() {
    const { data: session, status } = useSession();
    const [mobileOpen, setMobileOpen] = useState(false);

    const closeMobileMenu = () => setMobileOpen(false);

    const username = session?.user?.username || session?.user?.email?.split("@")[0];

    return (
        <header className="relative z-40 w-full bg-black/70 backdrop-blur-md border-b border-white/10 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
                {/* Logo */}
                <Link
                    href="/"
                    className="font-bold text-2xl sm:text-3xl md:text-4xl text-white tracking-tight hover:opacity-90 transition-opacity"
                    onClick={closeMobileMenu}
                >
                    Reviewboxd
                </Link>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex font-semibold items-center gap-6 lg:gap-8 text-sm lg:text-base text-white">
                    {status === "loading" ? (
                        <Spinner variant="infinite" className="text-white w-5 h-5" />
                    ) : session?.user ? (
                        <UserDetails />
                    ) : (
                        <div className="flex items-center gap-5">
                            <SignInTrigger />
                            <CreateAccountTrigger />
                        </div>
                    )}

                    <Link className="text-white hover:text-[#D7E0E8] transition-colors" href="/films">
                        Movies
                    </Link>
                    <Link className="text-white hover:text-[#D7E0E8] transition-colors" href="/shows">
                        Series
                    </Link>
                    <SearchBar />
                </nav>

                {/* Mobile Menu Toggle Button */}
                <button
                    type="button"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle Navigation Menu"
                    className="md:hidden p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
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
                        className="md:hidden overflow-hidden bg-neutral-950/95 border-b border-white/10 px-4 pt-3 pb-6 text-white shadow-2xl"
                    >
                        {/* Search on mobile */}
                        <div className="mb-4">
                            <SearchBar
                                className="w-full px-3.5 py-2.5 bg-neutral-900 border border-white/15 rounded-lg text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#04AB1D]"
                                onSearch={closeMobileMenu}
                            />
                        </div>

                        {/* Mobile Links */}
                        <div className="flex flex-col gap-3 text-base font-medium">
                            <Link
                                href="/films"
                                onClick={closeMobileMenu}
                                className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                            >
                                Movies
                            </Link>
                            <Link
                                href="/shows"
                                onClick={closeMobileMenu}
                                className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                            >
                                Series
                            </Link>

                            <div className="h-px w-full bg-white/10 my-1"></div>

                            {status === "loading" ? (
                                <div className="py-2 px-3">
                                    <Spinner variant="infinite" className="text-white w-5 h-5" />
                                </div>
                            ) : session?.user ? (
                                <div className="flex flex-col gap-2">
                                    <div className="text-xs uppercase tracking-wider text-slate-400 px-3 pt-1">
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
                                        href={`/films/${username}`}
                                        onClick={closeMobileMenu}
                                        className="px-3 py-2 rounded-md hover:bg-white/10 transition-colors"
                                    >
                                        Watched Films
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
                                    <div onClick={closeMobileMenu} className="px-3 py-2">
                                        <SignInTrigger />
                                    </div>
                                    <div onClick={closeMobileMenu} className="px-3 py-2">
                                        <CreateAccountTrigger />
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}