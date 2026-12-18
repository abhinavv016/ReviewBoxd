interface ContentDetailsCardProps {
    details: {
        studio: string[];
        country: string[];
        spoken_language: string[];
        genres: string[];
    };
}

export default function ContentDetailsCard({ details }: ContentDetailsCardProps) {
    const sections = [
        { label: "Studios", items: details.studio },
        { label: "Country", items: details.country },
        { label: "Spoken Language", items: details.spoken_language },
        { label: "Genres", items: details.genres },
    ].filter((section) => Array.isArray(section.items) && section.items.length > 0);

    if (sections.length === 0) return null;

    return (
        <div className="w-full rounded-xl border border-[#D4AF37]/20 bg-[#14171F]/85 backdrop-blur-sm p-4 shadow-xl">
            <h2 className="text-[11px] font-semibold tracking-wider uppercase text-[#A19B8F]">
                Details
            </h2>
            <div className="h-px w-full bg-[#D4AF37]/15 my-2.5" />

            <div className="flex flex-col gap-3">
                {sections.map(({ label, items }) => (
                    <div key={label} className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A19B8F]">
                            {label}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {items.map((value, idx) => (
                                <span
                                    key={`${label}-${idx}`}
                                    className="bg-[#0E1118] border border-white/10 text-xs px-2 py-0.5 rounded-sm text-[#F5F2EB]"
                                >
                                    {value}
                                </span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
