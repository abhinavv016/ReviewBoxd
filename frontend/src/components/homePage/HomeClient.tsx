"use client";

import React, { useState } from "react";
import MovieIcon from "@/icons/movieIcon";
import CreateAccount from "@/components/createaccount/page";
import FetchMovieCard from "@/components/homePage/MovieCard";
import FetchTvCard from "@/components/homePage/TvCard";
import { motion } from "framer-motion";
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
        <div className="flex justify-center">
            <div className="flex flex-col mt-10 px-4 md:px-40 lg:px-65 w-full max-w-[1440px]">

                <h2 className="text-[20px] md:text-[28px] lg:text-[36px] text-white font-bold leading-[28px] md:leading-[36px] lg:leading-[48px] text-center">
                    Track content you've watched. <br />
                    Save those you want to see. <br />
                    Tell your friends what's good.
                </h2>

                <div className="flex justify-center mt-6 md:mt-10">
                    <button
                        type="button"
                        onClick={() => setIsAccount(true)}
                        className="bg-[#04AB1D] hover:bg-[#008814] text-white font-bold px-3 py-1.5 rounded-sm "
                    >
                        Get Started - it's free !!
                    </button>
                </div>

                <div className="mt-4 md:mt-6 text-[16px] md:text-[20px] text-[#8898A9] flex justify-center items-center gap-2">
                    The Social Network for Cinephiles
                    <MovieIcon />
                </div>

                <div className="mt-5 text-[#8898A9] text-base font-medium">
                    POPULAR MOVIES THIS WEEK
                </div>
                <div className="h-px w-full max-w-[1440px] bg-[#99A9BB]"></div>
                <div className="flex justify-center">
                    <div className="flex flex-row gap-4 md:gap-5 py-4 max-w-6xl overflow-x-auto md:overflow-visible px-4 md:px-0">
                        {movies.map((movie) => (
                            <FetchMovieCard key={movie.id} movie={movie} />
                        ))}
                    </div>
                </div>

                <div className="mt-5 text-[#8898A9] text-base font-medium">
                    POPULAR TV SHOWS THIS WEEK
                </div>
                <div className="h-px w-full max-w-6xl bg-[#99A9BB] mx-auto"></div>
                <div className="flex justify-center">
                    <div className="flex flex-row gap-4 md:gap-5 py-4 max-w-6xl overflow-x-auto md:overflow-visible px-4 md:px-0">
                        {tv.map((tvShow) => (
                            <FetchTvCard key={tvShow.id} tv={tvShow} />
                        ))}
                    </div>
                </div>

                <div className="text-[#8898A9] mt-5 text-base font-medium">
                    REVIEWBOXD LET'S YOU...
                </div>
                <div className="flex justify-center">
                    <div className="h-px w-full max-w-6xl bg-[#99A9BB]"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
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
                

                <motion.div>
                    {isAccount && <CreateAccount onClose={() => setIsAccount(false)} />}
                </motion.div>
            </div>
        </div>
    );
}