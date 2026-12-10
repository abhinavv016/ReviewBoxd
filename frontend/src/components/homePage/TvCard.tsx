"use client";

import { motion } from "framer-motion";
import Link from "next/link";

interface TvProps {
    id: number;
    name?: string;
    poster_path: string | null;
    media_type: string;
}

export default function FetchTvCard({ tv }: { tv: TvProps }) {
    if (!tv || !tv.name) return null;

    return (
        <Link href={`/content/tv/${tv.id}`} className="shrink-0">
            <motion.div
                whileHover={{
                    scale: 1.05,
                    transition: { duration: 0.2 }
                }}
                className="w-[130px] h-[195px] sm:w-[150px] sm:h-[230px] shrink-0 rounded-md border-2 border-white/10 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer transition-colors"
            >
                {tv.poster_path ? (
                    <img
                        src={tv.poster_path}
                        alt={tv.name}
                        className="w-full h-full object-cover rounded-md"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-slate-400">
                        {tv.name}
                    </div>
                )}
            </motion.div>
        </Link>
    );
}