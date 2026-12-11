export function CinemaLoader({ compact = false }: { compact?: boolean }) {
    return (
        <div
            className={`w-full flex flex-col items-center justify-center select-none ${
                compact ? "min-h-[45vh]" : "min-h-[65vh]"
            }`}
        >
            <div className="cinema-loader-reveal relative flex flex-col items-center gap-4 px-6 py-8">
                {/* Warm ambient projector spotlight */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center"
                >
                    <div className="w-56 h-24 rounded-full bg-[#D4AF37]/12 blur-3xl" />
                </div>

                {/* Subtle editorial wordmark */}
                <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold tracking-[0.42em] uppercase text-[#F5F2EB]/75">
                    <span>REVIEW</span>
                    <span className="text-[#D4AF37]">BOXD</span>
                </div>

                {/* Gliding gold projector beam */}
                <div className="relative w-44 sm:w-52 h-[2px] rounded-full bg-white/10 overflow-hidden">
                    <div className="projector-sweep absolute inset-y-0 left-0 w-20 rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-[#F5E6A8] shadow-[0_0_12px_rgba(212,175,55,0.85)]" />
                </div>

                {/* Film-gate golden pips */}
                <div aria-hidden="true" className="flex items-center gap-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                        <span
                            key={i}
                            className="cinema-pip w-1 h-2 rounded-full bg-[#D4AF37]/80"
                            style={{ animationDelay: `${i * 0.12}s` }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export function CinemaInlinePulse() {
    return (
        <div aria-hidden="true" className="flex items-center gap-1.5 px-2 py-1">
            {[0, 1, 2].map((i) => (
                <span
                    key={i}
                    className="cinema-pip w-1.5 h-1.5 rounded-full bg-[#D4AF37]"
                    style={{ animationDelay: `${i * 0.15}s` }}
                />
            ))}
        </div>
    );
}
