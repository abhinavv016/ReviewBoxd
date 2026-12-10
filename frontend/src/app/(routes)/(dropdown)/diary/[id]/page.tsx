import Activity from "@/components/profileDropdown/ActivityBar";

export default function Diary() {
    return (
        <div className="w-full pb-16">
            <Activity />
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 mt-6">
                <div className="flex flex-col">
                    <div className="text-[#8898A9] text-xs sm:text-sm font-semibold tracking-wider uppercase">
                        DIARY
                    </div>
                    <div className="h-px w-full bg-[#99A9BB]/30 mt-2"></div>
                    <p className="text-slate-400 py-12 text-center text-sm sm:text-base">
                        Your diary entries will appear here.
                    </p>
                </div>
            </div>
        </div>
    );
}