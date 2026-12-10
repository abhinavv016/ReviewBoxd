import Link from "next/link";

export default function Welcome() {
    return (
        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 mt-16 sm:mt-24 md:mt-32 text-center text-white pb-20">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight">
                Take your first step into <br />
                a larger world...
            </h1>

            <p className="mt-6 text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
                We&apos;re your home for logging, rating, and reviewing films and series, your watchlist of titles to see, your source for lists and inspiration, a cast and crew database, and an activity stream of passionate screen criticism, discussion, and discovery.
            </p>

            <div className="mt-12 pt-8 border-t border-white/10">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-6">
                    How Reviewboxd works
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                    <div className="bg-slate-900/60 border border-white/10 p-5 rounded-lg">
                        <div className="text-2xl mb-2">👁️</div>
                        <h3 className="font-semibold text-white mb-1">Track & Log</h3>
                        <p className="text-xs sm:text-sm text-slate-400">Keep a record of every film and TV series you watch.</p>
                    </div>
                    <div className="bg-slate-900/60 border border-white/10 p-5 rounded-lg">
                        <div className="text-2xl mb-2">⭐</div>
                        <h3 className="font-semibold text-white mb-1">Rate & Review</h3>
                        <p className="text-xs sm:text-sm text-slate-400">Share your genuine reactions with star ratings and reviews.</p>
                    </div>
                    <div className="bg-slate-900/60 border border-white/10 p-5 rounded-lg">
                        <div className="text-2xl mb-2">📑</div>
                        <h3 className="font-semibold text-white mb-1">Build Watchlists</h3>
                        <p className="text-xs sm:text-sm text-slate-400">Save titles you want to watch and compile custom lists.</p>
                    </div>
                </div>

                <div className="mt-8">
                    <Link
                        href="/"
                        className="inline-block bg-[#04AB1D] hover:bg-[#008814] text-white font-bold px-6 py-2.5 rounded-md text-sm transition-colors cursor-pointer"
                    >
                        Explore Reviewboxd
                    </Link>
                </div>
            </div>
        </div>
    );
}