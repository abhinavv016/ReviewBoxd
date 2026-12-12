"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface ViewMoreArrowCardProps {
    href: string;
    label: string;
    text?: string;
}

export default function ViewMoreArrowCard({
    href,
    label,
    text = "Top 50",
}: ViewMoreArrowCardProps) {
    return (
        <Link href={href} prefetch={false} aria-label={label} className="shrink-0">
            <motion.div
                whileHover={{
                    scale: 1.05,
                    transition: { duration: 0.2 },
                }}
                className="group w-[130px] h-[195px] sm:w-[150px] sm:h-[230px] shrink-0 rounded-md border-2 border-[#D4AF37]/25 hover:border-[#D4AF37] bg-[#14171F]/90 hover:bg-[#1B1F2A] flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors"
            >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#D4AF37]/15 group-hover:bg-[#D4AF37] flex items-center justify-center transition-colors">
                    <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37] group-hover:text-[#0A0B0F] transition-colors" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] tracking-wide transition-colors text-center px-2">
                    {text}
                </span>
            </motion.div>
        </Link>
    );
}
