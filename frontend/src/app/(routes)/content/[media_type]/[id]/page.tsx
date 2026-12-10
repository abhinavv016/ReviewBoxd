import Cast from "@/components/contentPage/castComp";
import Crew from "@/components/contentPage/crewComp";
import Details from "@/components/contentPage/detailsComp";
import fetchComp from "@/lib/fetchDetails";
import Tabs from "@/components/contentPage/tabsComp";
import WatchedMovie from "@/components/activity/watchMovie";
import WatchedSeries from "@/components/activity/watchSeries";
import { getServerSession } from "next-auth";
import NotUser from "@/components/activity/notSigninUser";
import { authOptions } from "@/lib/auth";

export default async function ContentPage({
    params,
}: {
    params: Promise<{ media_type: string; id: string }>;
}) {
    const session = await getServerSession(authOptions);
    const { media_type, id } = await params;

    const result = await fetchComp({ media_type, id });
    const cast = await Cast({ params: { media_type, id } });
    const crewDetails = await Crew({ params: { media_type, id } });
    const details = await Details({ params: { media_type, id } });

    const directors = crewDetails.directors;
    const topCrew = crewDetails.topCrew;

    const studio = details.studio;
    const country = details.country;
    const spoken_language = details.spoken_language;
    const genres = details.genres;
    const networks = result.data.details?.networks?.[0]?.name || null;

    const content = result.data.details || {};
    const title = content.title || content.name || "Unknown Title";
    const releaseYear = (content.release_date || content.first_air_date)?.slice(0, 4);

    return (
        <div className="relative w-full min-h-screen bg-black text-white overflow-x-hidden pb-16">
            {/* Backdrop Banner */}
            <div className="absolute inset-0 z-0 h-[380px] sm:h-[460px] md:h-[550px] overflow-hidden">
                {content.backdrop_path && (
                    <>
                        <div
                            className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-35 scale-110"
                            style={{
                                backgroundImage: `url(https://image.tmdb.org/t/p/original${content.backdrop_path})`,
                            }}
                        />
                        <img
                            src={`https://image.tmdb.org/t/p/original${content.backdrop_path}`}
                            alt=""
                            className="w-full h-full object-cover object-center opacity-40"
                        />
                    </>
                )}
                {/* Gradient Masks */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/30" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-black/80" />
            </div>

            {/* Content Container */}
            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 md:pt-36">
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    
                    {/* Left: Poster */}
                    <div className="w-36 sm:w-48 lg:w-60 shrink-0 aspect-[2/3] rounded-lg border-2 border-slate-600/80 overflow-hidden shadow-2xl bg-slate-800 mx-auto sm:mx-0">
                        {content.poster_path ? (
                            <img
                                src={`https://image.tmdb.org/t/p/w500${content.poster_path}`}
                                alt={title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-slate-400">
                                {title}
                            </div>
                        )}
                    </div>

                    {/* Middle: Details & Tabs */}
                    <div className="flex-1 min-w-0 w-full">
                        <div className="flex flex-col">
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
                                {title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base text-slate-300 mt-2">
                                {releaseYear && <span className="font-semibold">{releaseYear}</span>}
                                {directors && (
                                    <span>
                                        Directed by <strong className="text-white">{directors}</strong>
                                    </span>
                                )}
                                {networks && (
                                    <span>
                                        Produced by <strong className="text-white">{networks}</strong>
                                    </span>
                                )}
                            </div>

                            {content.tagline && (
                                <p className="mt-3 text-sm sm:text-base italic text-slate-300">
                                    &ldquo;{content.tagline}&rdquo;
                                </p>
                            )}

                            {content.overview && (
                                <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                                    {content.overview}
                                </p>
                            )}
                        </div>

                        {/* Mobile Action Card: Displayed right here on screens < lg */}
                        <div className="lg:hidden mt-6 w-full max-w-sm mx-auto sm:mx-0">
                            {!session ? (
                                <NotUser />
                            ) : directors ? (
                                <WatchedMovie
                                    media={{
                                        id: String(content.id),
                                        title: title,
                                        poster_path: content.poster_path,
                                        media_type: media_type,
                                        release_date: content.release_date,
                                    }}
                                />
                            ) : (
                                <WatchedSeries
                                    media={{
                                        id: String(id),
                                        title: title,
                                        poster_path: content.poster_path,
                                        media_type: media_type,
                                        release_date: content.release_date,
                                    }}
                                />
                            )}
                        </div>

                        {/* Cast, Crew, Details Tabs */}
                        <div className="w-full mt-6">
                            <Tabs
                                cast={cast ?? []}
                                crew={topCrew ?? []}
                                details={{
                                    studio: studio ?? [],
                                    country: country ?? [],
                                    spoken_language: spoken_language ?? [],
                                    genres: genres ?? [],
                                }}
                            />
                        </div>
                    </div>

                    {/* Right: Desktop Action Card (hidden on mobile, visible on lg+) */}
                    <div className="hidden lg:block w-64 shrink-0">
                        {!session ? (
                            <NotUser />
                        ) : directors ? (
                            <WatchedMovie
                                media={{
                                    id: String(content.id),
                                    title: title,
                                    poster_path: content.poster_path,
                                    media_type: media_type,
                                    release_date: content.release_date,
                                }}
                            />
                        ) : (
                            <WatchedSeries
                                media={{
                                    id: String(id),
                                    title: title,
                                    poster_path: content.poster_path,
                                    media_type: media_type,
                                    release_date: content.release_date,
                                }}
                            />
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}