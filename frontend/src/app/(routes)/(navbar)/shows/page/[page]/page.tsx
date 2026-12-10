import Link from "next/link";
import React from "react";

async function getShows(page: number) {
  const res = await fetch(`http://localhost:4000/shows/page/${page}`, {
    cache: "no-store",
  });

  if (!res.ok) throw new Error("Failed to fetch shows");

  return res.json();
}

export default async function ShowsPage({ params }: { params: Promise<{ page: string }> }) {
  const resolvedParams = await params;
  const page = parseInt(resolvedParams.page, 10) || 1;
  const data = await getShows(page);
  const shows = data.shows || [];

  const nextPage = page + 1;
  const prevPage = page > 1 ? page - 1 : 1;

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pb-12">
      <div className="flex flex-col mt-8 sm:mt-12 font-medium">
        <div className="flex justify-between items-center">
          <div className="text-[#8898A9] text-base sm:text-lg font-bold tracking-wider">SHOWS</div>
          <div className="text-xs sm:text-sm text-slate-400">Page {page}</div>
        </div>
        <div className="h-px w-full bg-[#99A9BB]/30 mt-2"></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3 sm:gap-4 mt-6">
        {shows.map((show: { id: number; poster_path: string | null; title?: string; name?: string }) => (
          <Link key={show.id} href={`/content/tv/${show.id}`}>
            <div className="w-full aspect-[2/3] rounded-md border-2 border-white/10 hover:border-[#04AB1D] overflow-hidden bg-slate-700 cursor-pointer transition-all hover:scale-105">
              {show.poster_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
                  alt={show.title || show.name || "Show"}
                  className="w-full h-full object-cover rounded-sm"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-slate-400">
                  {show.title || show.name}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="flex justify-between items-center mt-8 sm:mt-10">
        <Link
          href={`/shows/page/${prevPage}`}
          className={`bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition ${
            page === 1 ? "opacity-50 pointer-events-none" : ""
          }`}
        >
          ← Previous
        </Link>

        <span className="text-xs sm:text-sm text-slate-400">Page {page}</span>

        <Link
          href={`/shows/page/${nextPage}`}
          className="bg-white text-black rounded-md px-4 py-2 font-medium text-xs sm:text-sm hover:bg-gray-200 transition"
        >
          Next →
        </Link>
      </div>
    </div>
  );
}