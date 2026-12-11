export default function Footer() {
    return (
        <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[#0E1118]/95 backdrop-blur-md text-[#F5F2EB] py-2 sm:py-3 px-3 sm:px-6 flex flex-row items-center justify-between gap-2 border-t border-[#D4AF37]/25 shadow-[0_-4px_24px_rgba(0,0,0,0.65)]">
            <span className="hidden xs:inline sm:inline text-[9px] sm:text-[11px] tracking-widest uppercase text-[#A19B8F]">
                Movies · Series · Anime
            </span>
            <span className="text-sm sm:text-xl font-bold tracking-wide font-serif text-[#D4AF37]">
                🎬 Reviewboxd
            </span>
            <span className="text-[9px] sm:text-[11px] tracking-wider text-[#A19B8F]">
                © 2025 Reviewboxd
            </span>
        </footer>
    );
}