export default function Footer() {
    return (
        <footer className="relative z-10 w-full mt-auto bg-[#0E1118]/95 backdrop-blur-md text-[#F5F2EB] py-3 sm:py-4 px-3 sm:px-6 flex flex-row items-center justify-between gap-2 border-t border-[#D4AF37]/25 shadow-[0_-4px_24px_rgba(0,0,0,0.65)]">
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