import Link from "next/link";
import type { PersonCreditLink } from "./castComp";
import CreditPersonCard from "./CreditPersonCard";

interface CreditsGridPageProps {
    mediaType: "movie" | "tv";
    id: string;
    title: string;
    roleType: "actor" | "crew";
    items: PersonCreditLink[];
}

export default function CreditsGridPage({
    mediaType,
    id,
    title,
    roleType,
    items,
}: CreditsGridPageProps) {
    const heading =
        roleType === "actor" ? `Cast of ${title}` : `Crew of ${title}`;
    const emptyMessage =
        roleType === "actor"
            ? `No cast listed for ${title}.`
            : `No crew listed for ${title}.`;

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 pb-16">
            <div className="flex flex-col mt-8 sm:mt-12 font-medium">
                <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                        <h1 className="text-[#F5F2EB] text-lg sm:text-2xl font-bold tracking-wider uppercase">
                            {heading}
                        </h1>
                        <p className="text-xs text-[#A19B8F] mt-1">
                            {items.length} {roleType === "actor" ? "cast members" : "crew members"}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex rounded-md bg-[#14171F] border border-white/10 p-0.5 text-xs">
                            <Link
                                href={`/content/${mediaType}/${id}/cast`}
                                prefetch={false}
                                className={`px-3 py-1 rounded transition-colors ${
                                    roleType === "actor"
                                        ? "bg-[#D4AF37] text-[#0A0B0F] font-semibold"
                                        : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                }`}
                            >
                                Cast
                            </Link>
                            <Link
                                href={`/content/${mediaType}/${id}/crew`}
                                prefetch={false}
                                className={`px-3 py-1 rounded transition-colors ${
                                    roleType === "crew"
                                        ? "bg-[#D4AF37] text-[#0A0B0F] font-semibold"
                                        : "text-[#A19B8F] hover:text-[#F5F2EB]"
                                }`}
                            >
                                Crew
                            </Link>
                        </div>

                        <Link
                            href={`/content/${mediaType}/${id}`}
                            prefetch={false}
                            className="text-xs sm:text-sm text-[#D4AF37] hover:text-[#E5C158] hover:underline transition-colors"
                        >
                            ← Back to {title}
                        </Link>
                    </div>
                </div>
                <div className="h-px w-full bg-[#D4AF37]/20 mt-3" />
            </div>

            {items.length === 0 ? (
                <p className="text-sm sm:text-base text-[#A19B8F] py-16 text-center">
                    {emptyMessage}
                </p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4 mt-6">
                    {items.map((person, index) => (
                        <CreditPersonCard
                            key={`${person.id ?? person.name}-${index}`}
                            person={person}
                            roleType={roleType}
                            variant="grid"
                            priority={index < 7}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
