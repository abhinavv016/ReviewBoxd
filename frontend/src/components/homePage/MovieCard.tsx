"use client";

import { motion } from "framer-motion";
import Link from "next/link";

interface MovieProps {
    id: number;
    title?: string;
    poster_path: string | null;
    media_type: string;
}

export default function FetchMovieCard({ movie }: { movie: MovieProps }) {
    if (!movie || !movie.title) return null;

    return (
        <Link href={`/content/movie/${movie.id}`} className="shrink-0">
            <motion.div
                whileHover={{
                    scale: 1.05,
                    transition: { duration: 0.2 }
                }}
                className="w-[130px] h-[195px] sm:w-[150px] sm:h-[230px] shrink-0 rounded-md border-2 border-white/10 hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] cursor-pointer transition-colors"
            >
                {movie.poster_path ? (
                    <img
                        src={movie.poster_path}
                        alt={movie.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover rounded-md"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-[#A19B8F]">
                        {movie.title}
                    </div>
                )}
            </motion.div>
        </Link>
    );
}