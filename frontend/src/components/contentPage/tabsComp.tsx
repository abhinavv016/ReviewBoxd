"use client";

import { useState } from "react";

type TabType = "cast" | "crew" | "details";

function Tabs({
    cast,
    crew,
    details,
}: {
    cast: string[];
    crew: string[];
    details: { studio: string[]; country: string[]; spoken_language: string[]; genres: string[] };
}) {
    const [activeTab, setActiveTab] = useState<TabType>("cast");
    const [showAll, setShowAll] = useState(false);

    const tabs: TabType[] = ["cast", "crew", "details"];
    const LIMIT = 30;

    const renderList = (items: string[]) => {
        const visibleItems = showAll ? items : items.slice(0, LIMIT);

        if (!items || items.length === 0) {
            return <span className="text-[#7B776E] text-xs">None listed</span>;
        }

        return (
            <div className="flex flex-wrap gap-1.5 w-full">
                {visibleItems.map((name, index) => (
                    <div key={index} className="bg-[#14171F] border border-white/10 text-xs md:text-sm px-2.5 py-1 rounded-sm text-[#F5F2EB]">
                        {name}
                    </div>
                ))}

                {items.length > LIMIT && (
                    <button
                        type="button"
                        onClick={() => setShowAll(!showAll)}
                        className="bg-[#1B1F2A] border border-[#D4AF37]/30 text-xs md:text-sm px-2.5 py-1 rounded-sm cursor-pointer hover:bg-[#D4AF37] hover:text-[#0A0B0F] text-[#D4AF37] font-medium transition-colors"
                    >
                        {showAll ? "Show Less" : `+${items.length - LIMIT} More`}
                    </button>
                )}
            </div>
        );
    };

    return (
        <div className="mt-6 md:mt-8 w-full max-w-full">
            {/* Tab Buttons */}
            <div className="flex border-b border-[#D4AF37]/20 w-full gap-4 md:gap-6 mb-3 md:mb-4">
                {tabs.map((tab) => (
                    <button
                        type="button"
                        key={tab}
                        onClick={() => {
                            setActiveTab(tab);
                            setShowAll(false);
                        }}
                        className={`pb-2 text-sm md:text-base capitalize cursor-pointer transition-colors ${
                            activeTab === tab
                                ? "border-b-2 border-[#D4AF37] text-[#D4AF37] font-semibold"
                                : "text-[#A19B8F] hover:text-[#D4AF37]"
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="w-full">
                {activeTab === "cast" && renderList(cast)}
                {activeTab === "crew" && renderList(crew)}
                {activeTab === "details" && (
                    <div className="flex flex-col text-sm md:text-base space-y-3 md:space-y-4">
                        {[
                            { label: "Studios", items: details.studio },
                            { label: "Country", items: details.country },
                            { label: "Spoken Language", items: details.spoken_language },
                            { label: "Genres", items: details.genres },
                        ].map(({ label, items }, i) => (
                            <div
                                key={i}
                                className="flex flex-col sm:flex-row sm:items-start sm:gap-3"
                            >
                                <div className="font-medium w-full sm:w-[160px] text-[#A19B8F] mb-1 sm:mb-0 shrink-0">
                                    {label}
                                </div>
                                <div className="flex-1">{renderList(items)}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Tabs;
