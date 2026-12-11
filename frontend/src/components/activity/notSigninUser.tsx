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
            <div className="flex flex-col items-center bg-[#14171F]/95 w-full rounded-md border border-[#D4AF37]/20 shadow-xl text-[#F5F2EB] text-sm">
                <button
                    type="button"
                    className="w-full text-center py-2.5 px-3 hover:text-[#D4AF37] cursor-pointer transition-colors font-medium"
                    onClick={() => setIsVisible(true)}
                >
                    Sign in to log, rate or review
                </button>
                <div className="border-t border-white/10 w-full"></div>
                <button
                    type="button"
                    onClick={copylink}
                    className="w-full text-center py-2 px-3 text-[#A19B8F] hover:text-[#F5F2EB] cursor-pointer transition-colors"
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