"use client";

import { motion } from "framer-motion";

interface Media {
    id: string;
    posterPath: string | null;
    title: string;
}

export default function RecentReviews({ recentReviews }: { recentReviews: Media[] }) {
    return (
        <div className="flex flex-col px-4 md:px-20 lg:px-65">
            <div className="mt-10 text-[#8898A9] text-base font-medium">
                JUST REVIEWED
            </div>
            <div className="h-px w-full max-w-[1440px] bg-[#99A9BB] mx-auto"></div>

            <div className="flex justify-center">
                <div className="flex flex-row gap-4 md:gap-5 py-4 max-w-6xl overflow-x-auto md:overflow-visible px-4 md:px-0">
                    {recentReviews.map((item) => (
                        <motion.div
                            whileHover={{ 
                                scale: 1.05,
                                transition: { duration: 0.2 } 
                            }}
                            key={item.id}
                            className="w-[150px] h-[230px] rounded-md border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer"
                        >
                            <img
                                src={`https://image.tmdb.org/t/p/w500${item.posterPath}`}
                                alt={item.title}
                                className="w-full h-full object-cover rounded-md"
                            />
                        </motion.div>
                    ))}
                </div>
            </div>

            <div className="flex flex-col items-center mt-20 text-white">
                <p className="text-3xl">
                    Write and share reviews. Compile your own lists. Share your life in film/series.
                </p>
                <p className="flex">
                    Sign up to create your own.
                </p>
            </div>
        </div>
    );
}