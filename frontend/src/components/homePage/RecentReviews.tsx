"use client";

import { motion } from "framer-motion";
import Link from "next/link";

interface Media {
    id: string;
    posterPath: string | null;
    title: string;
}

export default function RecentReviews({ recentReviews }: { recentReviews: Media[] }) {
    return (
        <div className="flex flex-col px-4 sm:px-6 md:px-8 max-w-6xl w-full mx-auto">
            <div className="mt-8 sm:mt-12 text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                JUST REVIEWED
            </div>
            <div className="h-px w-full bg-[#99A9BB]/30 my-2"></div>

            <div className="w-full">
                <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                    {recentReviews.map((item) => (
                        <Link key={item.id} href={`/content/movie/${item.id}`} className="shrink-0">
                            <motion.div
                                whileHover={{ 
                                    scale: 1.05,
                                    transition: { duration: 0.2 } 
                                }}
                                className="w-[130px] h-[195px] sm:w-[150px] sm:h-[230px] shrink-0 rounded-md border-2 border-white/10 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer transition-colors"
                            >
                                <img
                                    src={`https://image.tmdb.org/t/p/w500${item.posterPath}`}
                                    alt={item.title}
                                    className="w-full h-full object-cover rounded-md"
                                />
                            </motion.div>
                        </Link>
                    ))}
                </div>
            </div>

            <div className="flex flex-col items-center mt-12 sm:mt-16 mb-8 text-white text-center px-4">
                <p className="text-lg sm:text-2xl md:text-3xl font-semibold max-w-2xl leading-snug">
                    Write and share reviews. Compile your own lists. Share your life in film/series.
                </p>
                <p className="text-sm sm:text-base text-slate-400 mt-2">
                    Sign up to create your own.
                </p>
            </div>
        </div>
    );
}