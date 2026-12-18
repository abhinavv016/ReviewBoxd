import Image from "next/image";
import Link from "next/link";
import { User as UserIcon } from "lucide-react";
import { getTmdbImageUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdbImage";
import type { PersonCreditLink } from "./castComp";

interface CreditPersonCardProps {
    person: PersonCreditLink;
    roleType: "actor" | "crew";
    variant?: "slider" | "grid";
    priority?: boolean;
}

export default function CreditPersonCard({
    person,
    roleType,
    variant = "slider",
    priority = false,
}: CreditPersonCardProps) {
    const targetRole =
        roleType === "actor"
            ? "actor"
            : person.job
                    ?.split(",")
                    .map((s) => s.trim())
                    .includes("Director")
                ? "director"
                : "crew";

    const roleText =
        roleType === "actor"
            ? person.character?.trim() || "Actor"
            : person.job?.trim() || "Crew";

    const imageSrc = getTmdbImageUrl(person.profile_path, "w185");
    const isSlider = variant === "slider";

    const cardBody = (
        <div
            className={`group flex flex-col ${
                isSlider
                    ? "w-[120px] sm:w-[134px] h-[256px] sm:h-[282px] shrink-0"
                    : "w-full h-full"
            } rounded-lg bg-[#14171F]/95 border border-white/10 hover:border-[#D4AF37]/75 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.55),0_0_12px_rgba(212,175,55,0.12)]`}
        >
            <div
                className={`relative w-full ${
                    isSlider ? "h-[172px] sm:h-[192px]" : "aspect-[2/3]"
                } bg-[#1B1F2A] overflow-hidden shrink-0`}
            >
                {imageSrc ? (
                    <Image
                        src={imageSrc}
                        alt={person.name}
                        fill
                        unoptimized
                        sizes={
                            isSlider
                                ? "(max-width: 640px) 120px, 134px"
                                : "(max-width: 640px) 45vw, (max-width: 1024px) 20vw, 13vw"
                        }
                        priority={priority}
                        loading={priority ? undefined : "lazy"}
                        placeholder="blur"
                        blurDataURL={POSTER_BLUR_DATA_URL}
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#7B776E]">
                        <UserIcon size={32} />
                    </div>
                )}
            </div>

            <div
                className={`p-2.5 flex flex-col gap-0.5 overflow-hidden ${
                    isSlider ? "flex-1" : "h-[78px] sm:h-[84px] shrink-0"
                }`}
            >
                <span className="text-xs sm:text-sm font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors line-clamp-2 leading-tight">
                    {person.name}
                </span>
                <span className="text-[11px] sm:text-xs text-[#A19B8F] line-clamp-2 leading-tight">
                    {roleText}
                </span>
            </div>
        </div>
    );

    if (!person.id) {
        return cardBody;
    }

    return (
        <Link
            href={`/person/${targetRole}/${person.id}`}
            prefetch={false}
            className={`block ${isSlider ? "w-[120px] sm:w-[134px] h-[256px] sm:h-[282px] shrink-0" : "w-full h-full"}`}
        >
            {cardBody}
        </Link>
    );
}
