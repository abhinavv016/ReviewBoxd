"use client";

import React, { useState } from "react";
import Link from "next/link";
import MovieIcon from "@/icons/movieIcon";
import CreateAccount from "@/components/createaccount/page";
import FetchMovieCard from "@/components/homePage/MovieCard";
import FetchTvCard from "@/components/homePage/TvCard";
import { AnimatePresence } from "framer-motion";
import ViewMoreArrowCard from "./ViewMoreArrowCard";
import UpcomingCard, { UpcomingMediaItem } from "./UpcomingCard";
import CurrentlyWatching from "./CurrentlyWatching";
import type { CurrentlyWatchingItem } from "@/lib/currentlyWatching";
import HeartIcon from "@/icons/heartIcon";
import ReviewIcon from "@/icons/reviewIcon";
import StarIcon from "@/icons/starIcon";
import EyeIcon from "@/icons/eyeIcon";
import DiaryIcon from "@/icons/diaryIcon";
import CollectionIcon from "@/icons/collectionIcon";
import Card from "./Cards";

interface MediaProps {
    id: number;
    title: string;
    name?: string;
    poster_path: string | null;
    media_type: string;
}

const cards = [
    { text: "Keep track of every film you’ve ever watched", hoverColor: "#1B5E3F", href: "/welcome", Icon: EyeIcon },
    { text: "Show some love for your favorite films, tv shows, lists and reviews with a “like”", hoverColor: "#6B2D3E", href: "/welcome", Icon: HeartIcon },
    { text: "Write and share reviews, and follow friends and other members to read theirs", hoverColor: "#23476B", href: "/welcome", Icon: ReviewIcon },
    { text: "Rate each film or tv show on a five-star scale to record and share your reaction", hoverColor: "#1B5E3F", href: "/welcome", Icon: StarIcon },
    { text: "Keep a diary of your film or tv shows watching", hoverColor: "#6B2D3E", href: "/welcome", Icon: DiaryIcon },
    { text: "Compile and share lists of films/tv shows on any topic", hoverColor: "#23476B", href: "/welcome", Icon: CollectionIcon },
];

export default function HomeClient({
    movies,
    tv,
    upcomingMovies = [],
    upcomingTv = [],
    username = null,
    currentlyWatching = [],
}: {
    movies: MediaProps[];
    tv: MediaProps[];
    upcomingMovies?: UpcomingMediaItem[];
    upcomingTv?: UpcomingMediaItem[];
    username?: string | null;
    currentlyWatching?: CurrentlyWatchingItem[];
}) {
    const [isAccount, setIsAccount] = useState(false);

    return (
        <div className="flex justify-center w-full">
            <div className="flex flex-col mt-6 sm:mt-10 px-4 sm:px-6 md:px-8 w-full max-w-6xl">

                <h2 className="text-2xl sm:text-3xl md:text-4xl text-[#F5F2EB] font-bold leading-snug sm:leading-normal md:leading-relaxed text-center max-w-3xl mx-auto">
                    Track content you&apos;ve watched. <br />
                    Save those you want to see. <br />
                    Tell your friends what&apos;s good.
                </h2>

                <div className="flex justify-center mt-5 sm:mt-8">
                    {username ? (
                        <Link
                            href={`/profile/${username}`}
                            className="bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] font-bold px-5 py-2.5 text-sm sm:text-base rounded-md transition-colors shadow-[0_4px_20px_rgba(212,175,55,0.3)] cursor-pointer"
                        >
                            Welcome back, {username} →
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsAccount(true)}
                            className="bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] font-bold px-5 py-2.5 text-sm sm:text-base rounded-md transition-colors shadow-[0_4px_20px_rgba(212,175,55,0.3)] cursor-pointer"
                        >
                            Get Started - it&apos;s free !!
                        </button>
                    )}
                </div>

                <div className="mt-4 sm:mt-6 text-sm sm:text-lg text-[#A19B8F] flex flex-wrap justify-center items-center gap-2 text-center">
                    <span>The Social Network for Cinephiles</span>
                    <MovieIcon />
                </div>

                {/* Currently Watching (released & upcoming episodes, hidden when empty) */}
                <CurrentlyWatching initialItems={currentlyWatching} />

                {/* Popular Movies */}
                <div className="mt-8 sm:mt-12 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    POPULAR MOVIES THIS WEEK
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>
                <div className="w-full">
                    <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                        {movies.map((movie, index) => (
                            <FetchMovieCard key={movie.id} movie={movie} priority={index < 5} />
                        ))}
                        <ViewMoreArrowCard
                            href="/popular/movies"
                            label="View Top 50 Popular Movies This Week"
                        />
                    </div>
                </div>

                {/* Popular TV Shows */}
                <div className="mt-6 sm:mt-10 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    POPULAR TV SHOWS THIS WEEK
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>
                <div className="w-full">
                    <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                        {tv.map((tvShow) => (
                            <FetchTvCard key={tvShow.id} tv={tvShow} />
                        ))}
                        <ViewMoreArrowCard
                            href="/popular/shows"
                            label="View Top 50 Popular TV Series This Week"
                        />
                    </div>
                </div>

                {/* Upcoming Movies */}
                {upcomingMovies.length > 0 && (
                    <>
                        <div className="mt-6 sm:mt-10 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                            UPCOMING MOVIES
                        </div>
                        <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>
                        <div className="w-full">
                            <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                                {upcomingMovies.map((movie) => (
                                    <UpcomingCard key={movie.id} item={movie} />
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {/* Upcoming TV Series */}
                {upcomingTv.length > 0 && (
                    <>
                        <div className="mt-6 sm:mt-10 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                            UPCOMING SERIES
                        </div>
                        <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>
                        <div className="w-full">
                            <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                                {upcomingTv.map((show) => (
                                    <UpcomingCard key={show.id} item={show} />
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {/* Features Section */}
                <div className="text-[#A19B8F] mt-8 sm:mt-12 text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    REVIEWBOXD LETS YOU...
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-3">
                    {cards.map((card, index) => (
                        <Card
                            key={index}
                            text={card.text}
                            hoverColor={card.hoverColor}
                            href={card.href}
                            Icon={card.Icon}
                        />
                    ))}
                </div>

                <AnimatePresence>
                    {isAccount && <CreateAccount onClose={() => setIsAccount(false)} />}
                </AnimatePresence>
            </div>
        </div>
    );
}