import Link from "next/link";
import React from "react";

async function getShows(page: number) {
    const res = await fetch(`http://localhost:4000/shows/page/${page}`, {
        cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch shows");

    return res.json();
}

export default async function ShowsPage({ params }: { params: { page: string } }) {
    const page = parseInt(params.page, 10) || 1;
    const data = await getShows(page);
    const shows = data.shows;

    const nextPage = page + 1;
    const prevPage = page > 1 ? page - 1 : 1;

    return (
        <>
            <div className="flex flex-col px-75 mt-10 text-white font-medium text-xl">
                <div className="text-[#8898A9] text-base font-medium">SHOWS</div>
                <div className="h-px w-full max-w-6xl bg-[#99A9BB] mt-1"></div>
            </div>

            <div className="grid grid-cols-7 p-4 gap-3 px-75">
                {shows.map((show: any) => (
                    <Link key={show.id} href={`/content/tv/${show.id}`}>
                        <div className="w-full h-full rounded-sm border-2 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer">
                            <img
                                src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
                                alt={show.title || show.name}
                                className="w-full h-full object-cover rounded-sm"
                            />
                        </div>
                    </Link>
                ))}
            </div>

            <div className="flex justify-between items-center px-75 mt-6 mb-10">
                <Link
                    href={`/shows/page/${prevPage}`}
                    className={`bg-white text-black rounded-sm px-4 py-2 font-medium hover:bg-gray-300 transition ${page === 1 ? "opacity-50 pointer-events-none" : ""
                        }`}
                >
                    Previous
                </Link>

                <Link
                    href={`/shows/page/${nextPage}`}
                    className="bg-white text-black rounded-sm px-4 py-2 font-medium hover:bg-gray-300 transition"
                >
                    Next
                </Link>
            </div>
        </>
    );
}