"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { PersonCreditLink } from "./castComp";
import CreditPersonCard from "./CreditPersonCard";

type TabType = "cast" | "crew";

const MAX_SLIDER_CARDS = 10;

function Tabs({
    mediaType,
    contentId,
    cast,
    crew,
}: {
    mediaType: string;
    contentId: string;
    cast: PersonCreditLink[];
    crew: PersonCreditLink[];
}) {
    const [activeTab, setActiveTab] = useState<TabType>("cast");
    const tabs: TabType[] = ["cast", "crew"];

    const renderPersonSlider = (items: PersonCreditLink[], roleType: "actor" | "crew") => {
        if (!items || items.length === 0) {
            return <span className="text-[#7B776E] text-xs">None listed</span>;
        }

        const visibleItems = items.slice(0, MAX_SLIDER_CARDS);
        const moreHref = `/content/${mediaType}/${contentId}/${roleType === "actor" ? "cast" : "crew"}`;
        const moreLabel = roleType === "actor" ? "More Cast" : "More Crew";

        return (
            <div className="flex flex-row items-stretch gap-3 sm:gap-4 py-2 w-full overflow-x-auto no-scrollbar scroll-smooth">
                {visibleItems.map((person, index) => (
                    <CreditPersonCard
                        key={`${person.id ?? person.name}-${index}`}
                        person={person}
                        roleType={roleType}
                        variant="slider"
                        priority={index < 5}
                    />
                ))}

                {items.length > MAX_SLIDER_CARDS && (
                    <Link
                        href={moreHref}
                        prefetch={false}
                        aria-label={moreLabel}
                        className="group w-[120px] sm:w-[134px] h-[256px] sm:h-[282px] shrink-0 rounded-lg bg-[#14171F]/90 hover:bg-[#1B1F2A] border border-dashed border-[#D4AF37]/40 hover:border-[#D4AF37] flex flex-col items-center justify-center gap-2.5 p-3 text-center transition-all duration-200 cursor-pointer"
                    >
                        <span className="w-10 h-10 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-[#0A0B0F] transition-colors">
                            <ArrowRight size={18} />
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors">
                            {moreLabel}
                        </span>
                        <span className="text-[11px] text-[#A19B8F]">
                            {items.length} total
                        </span>
                    </Link>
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
                        onClick={() => setActiveTab(tab)}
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
                {activeTab === "cast" && renderPersonSlider(cast, "actor")}
                {activeTab === "crew" && renderPersonSlider(crew, "crew")}
            </div>
        </div>
    );
}

export default Tabs;
