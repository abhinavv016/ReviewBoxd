"use client";

import React, { useState } from "react";
import MovieIcon from "@/icons/movieIcon";
import CreateAccount from "@/components/createaccount/page";
import FetchMovieCard from "@/components/homePage/MovieCard";
import FetchTvCard from "@/components/homePage/TvCard";
import { AnimatePresence, motion } from "framer-motion";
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
    { text: "Keep track of every film you’ve ever watched", hoverColor: "#00C030", href: "/welcome", Icon: EyeIcon },
    { text: "Show some love for your favorite films, tv shows, lists and reviews with a “like”", hoverColor: "#EE7000", href: "/welcome", Icon: HeartIcon },
    { text: "Write and share reviews, and follow friends and other members to read theirs", hoverColor: "#1E9CE4", href: "/welcome", Icon: ReviewIcon },
    { text: "Rate each film or tv show on a five-star scale to record and share your reaction", hoverColor: "#00C030", href: "/welcome", Icon: StarIcon },
    { text: "Keep a diary of your film or tv shows watching", hoverColor: "#EE7000", href: "/welcome", Icon: DiaryIcon },
    { text: "Compile and share lists of films/tv shows on any topic", hoverColor: "#1E9CE4", href: "/welcome", Icon: CollectionIcon },
];

export default function HomeClient({ movies, tv }: { movies: MediaProps[], tv: MediaProps[] }) {
    const [isAccount, setIsAccount] = useState(false);

    return (
        <div className="flex justify-center w-full">
            <div className="flex flex-col mt-6 sm:mt-10 px-4 sm:px-6 md:px-8 w-full max-w-6xl">

                <h2 className="text-2xl sm:text-3xl md:text-4xl text-white font-bold leading-snug sm:leading-normal md:leading-relaxed text-center max-w-3xl mx-auto">
                    Track content you&apos;ve watched. <br />
                    Save those you want to see. <br />
                    Tell your friends what&apos;s good.
                </h2>

                <div className="flex justify-center mt-5 sm:mt-8">
                    <button
                        type="button"
                        onClick={() => setIsAccount(true)}
                        className="bg-[#04AB1D] hover:bg-[#008814] text-white font-bold px-4 py-2 text-sm sm:text-base rounded-md transition-colors shadow-lg cursor-pointer"
                    >
                        Get Started - it&apos;s free !!
                    </button>
                </div>

                <div className="mt-4 sm:mt-6 text-sm sm:text-lg text-[#8898A9] flex flex-wrap justify-center items-center gap-2 text-center">
                    <span>The Social Network for Cinephiles</span>
                    <MovieIcon />
                </div>

                {/* Popular Movies */}
                <div className="mt-8 sm:mt-12 text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    POPULAR MOVIES THIS WEEK
                </div>
                <div className="h-px w-full bg-[#99A9BB]/30 my-2"></div>
                <div className="w-full">
                    <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                        {movies.map((movie) => (
                            <FetchMovieCard key={movie.id} movie={movie} />
                        ))}
                    </div>
                </div>

                {/* Popular TV Shows */}
                <div className="mt-6 sm:mt-10 text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    POPULAR TV SHOWS THIS WEEK
                </div>
                <div className="h-px w-full bg-[#99A9BB]/30 my-2"></div>
                <div className="w-full">
                    <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                        {tv.map((tvShow) => (
                            <FetchTvCard key={tvShow.id} tv={tvShow} />
                        ))}
                    </div>
                </div>

                {/* Features Section */}
                <div className="text-[#8898A9] mt-8 sm:mt-12 text-xs sm:text-sm font-semibold tracking-wider uppercase">
                    REVIEWBOXD LETS YOU...
                </div>
                <div className="h-px w-full bg-[#99A9BB]/30 my-2"></div>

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