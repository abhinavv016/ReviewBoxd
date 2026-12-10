export default function Footer() {
    return (
        <footer className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-r from-red-600 to-red-800 text-white py-2 sm:py-3 px-3 sm:px-6 flex flex-row items-center justify-between gap-2 border-t-2 border-white/15 shadow-[0_-4px_24px_rgba(229,9,20,0.4)]">
            <span className="hidden xs:inline sm:inline text-[9px] sm:text-[11px] tracking-widest uppercase opacity-80">
                Movies · Series · Anime
            </span>
            <span className="text-sm sm:text-xl font-bold tracking-wide font-serif">
                🎬 Reviewboxd
            </span>
            <span className="text-[9px] sm:text-[11px] tracking-wider opacity-80">
                © 2025 Reviewboxd
            </span>
        </footer>
    );
}