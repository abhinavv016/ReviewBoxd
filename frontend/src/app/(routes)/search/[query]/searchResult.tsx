"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { Content } from "@/lib/fetchContent";
import { getTmdbImageUrl, isTmdbUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";

interface SearchResultProps {
    decodedQuery: string;
    contents: Content[];
}

export default function SearchResult({ decodedQuery, contents }: SearchResultProps) {
    const sortedContent = [...contents]
        .filter((c) => c.poster_path)
        .sort((a, b) => Number(b.popularity ?? 0) - Number(a.popularity ?? 0));

    if (sortedContent.length === 0) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-16 text-center text-[#A19B8F]">
                <p className="text-lg">No results found for &ldquo;{decodedQuery}&rdquo;.</p>
                <p className="text-sm mt-2 text-[#7B776E]">Try searching with a different title or keyword.</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pb-16">
            {/* Header */}
            <div className="flex flex-col items-center mt-8 sm:mt-12 mb-6">
                <h2 className="text-[#A19B8F] text-center text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    SHOWING MATCHES FOR &ldquo;<span className="text-[#D4AF37]">{decodedQuery.toUpperCase()}</span>&rdquo;
                </h2>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-3"></div>
            </div>

            {/* Results */}
            <ul className="space-y-6 w-full">
                <AnimatePresence>
                    {sortedContent.map((content, index) => {
                        const releaseYear = content.release_date?.slice(0, 4);
                        return (
                            <motion.li
                                key={`${content.media_type}-${content.id}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{
                                    delay: Math.min(index * 0.04, 0.4),
                                    duration: 0.3,
                                    ease: "easeOut",
                                }}
                                className="flex flex-col gap-4 text-[#F5F2EB]"
                            >
                                <Link
                                    href={`/content/${content.media_type}/${content.id}`}
                                    prefetch={false}
                                    className="flex gap-4 sm:gap-5 cursor-pointer group"
                                >
                                    {/* Poster */}
                                    <div className="relative w-20 sm:w-28 aspect-[2/3] shrink-0 rounded-md border-2 border-white/10 group-hover:border-[#D4AF37] overflow-hidden bg-[#1B1F2A] transition-colors">
                                        {(() => {
                                            const posterSrc = getTmdbImageUrl(content.poster_path, "w342");
                                            return posterSrc ? (
                                                <Image
                                                    src={posterSrc}
                                                    alt={content.title}
                                                    fill
                                                    sizes="(max-width: 640px) 80px, 112px"
                                                    priority={index < 4}
                                                    loading={index < 4 ? undefined : "lazy"}
                                                    placeholder="blur"
                                                    blurDataURL={POSTER_BLUR_DATA_URL}
                                                    unoptimized={!isTmdbUrl(posterSrc)}
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center p-2 text-center text-[10px] text-[#A19B8F]">
                                                    {content.title}
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* Info */}
                                    <div className="flex flex-col justify-start">
                                        <h3 className="text-base sm:text-xl font-bold group-hover:text-[#D4AF37] transition-colors leading-snug">
                                            {content.title} {releaseYear ? <span className="text-[#A19B8F] font-normal">({releaseYear})</span> : null}
                                        </h3>
                                        {content.overview && (
                                            <p className="mt-1.5 text-[#A19B8F] text-xs sm:text-sm line-clamp-3 sm:line-clamp-4 leading-relaxed">
                                                {content.overview}
                                            </p>
                                        )}
                                    </div>
                                </Link>

                                {/* Divider */}
                                <div className="h-px w-full bg-[#D4AF37]/15"></div>
                            </motion.li>
                        );
                    })}
                </AnimatePresence>
            </ul>
        </div>
    );
}