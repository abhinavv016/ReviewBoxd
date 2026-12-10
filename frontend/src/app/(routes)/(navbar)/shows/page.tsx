import Link from "next/link";

export default function Shows() {
    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 mt-8 sm:mt-12 text-[#8898A9] font-medium text-base">
            <div className="flex justify-between items-center">
                <h1 className="text-white text-lg sm:text-xl font-bold tracking-wider">SHOWS</h1>
                <Link
                    href="/shows/page/1"
                    className="font-medium text-xs sm:text-sm text-[#00E054] hover:underline"
                >
                    BROWSE ALL SHOWS →
                </Link>
            </div>
            <div className="h-px w-full bg-[#99A9BB]/30 mt-2"></div>
        </div>
    );
}