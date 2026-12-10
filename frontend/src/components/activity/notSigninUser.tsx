'use client';

import { useState } from "react";
import LoginForm from "../login/page";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "framer-motion";

export default function NotUser() {
    const [isVisible, setIsVisible] = useState(false);
    const pathname = usePathname();

    const copylink = () => {
        const base = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        navigator.clipboard.writeText(base + pathname);
        alert("Copied link to clipboard!");
    };

    return (
        <div className="w-full">
            <div className="flex flex-col items-center bg-[#0E344E] w-full rounded-md border border-white/10 shadow-md text-white text-sm">
                <button
                    type="button"
                    className="w-full text-center py-2.5 px-3 hover:text-[#00E054] cursor-pointer transition-colors font-medium"
                    onClick={() => setIsVisible(true)}
                >
                    Sign in to log, rate or review
                </button>
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={copylink}
                    className="w-full text-center py-2 px-3 text-slate-300 hover:text-white cursor-pointer transition-colors"
                >
                    Share
                </button>
            </div>
            <AnimatePresence>
                {isVisible && <LoginForm onClose={() => setIsVisible(false)} />}
            </AnimatePresence>
        </div>
    );
}