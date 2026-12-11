import PosterCard from "./PosterCard";

interface Media {
    id: string;
    posterPath: string | null;
    title: string;
    mediaType?: string;
}

export default function RecentReviews({
    recentReviews,
    isLoggedIn = false,
}: {
    recentReviews: Media[];
    isLoggedIn?: boolean;
}) {
    return (
        <div className="flex flex-col px-4 sm:px-6 md:px-8 max-w-6xl w-full mx-auto">
            <div className="mt-8 sm:mt-12 text-[#A19B8F] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                JUST REVIEWED
            </div>
            <div className="h-px w-full bg-[#D4AF37]/20 my-2"></div>

            <div className="w-full">
                <div className="flex flex-row gap-3 sm:gap-5 py-3 w-full overflow-x-auto no-scrollbar scroll-smooth">
                    {recentReviews.map((item) => (
                        <PosterCard
                            key={item.id}
                            id={item.id}
                            title={item.title}
                            posterPath={item.posterPath}
                            mediaType={item.mediaType === "tv" ? "tv" : "movie"}
                        />
                    ))}
                </div>
            </div>

            <div className="flex flex-col items-center mt-12 sm:mt-16 mb-8 text-[#F5F2EB] text-center px-4">
                <p className="text-lg sm:text-2xl md:text-3xl font-semibold max-w-2xl leading-snug">
                    Write and share reviews. Compile your own lists. Share your life in film/series.
                </p>
                <p className="text-sm sm:text-base text-[#A19B8F] mt-2">
                    {isLoggedIn
                        ? "Open any movie or series to log, rate, and review."
                        : "Sign up to create your own."}
                </p>
            </div>
        </div>
    );
}
