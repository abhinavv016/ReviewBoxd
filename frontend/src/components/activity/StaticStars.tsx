import { FaStar } from "react-icons/fa6";

interface StaticStarsProps {
    rating: number | null;
    sizeClass?: string;
}

export default function StaticStars({ rating, sizeClass = "w-3.5 h-3.5 sm:w-4 sm:h-4" }: StaticStarsProps) {
    if (rating === null || rating <= 0) {
        return <span className="text-xs text-[#7B776E]">No rating</span>;
    }

    return (
        <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((starIndex) => {
                const fillPercent =
                    rating >= starIndex ? "100%" : rating >= starIndex - 0.5 ? "50%" : "0%";

                return (
                    <span key={starIndex} className={`relative inline-block ${sizeClass}`}>
                        <FaStar className="w-full h-full text-[#D6D3CD]/25" />
                        <span
                            className="absolute inset-y-0 left-0 overflow-hidden"
                            style={{ width: fillPercent }}
                        >
                            <FaStar className={`${sizeClass} max-w-none text-[#D4AF37]`} />
                        </span>
                    </span>
                );
            })}
        </div>
    );
}
