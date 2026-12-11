"use client";

import { useState } from "react";
import { FaStar } from "react-icons/fa6";

interface StarRatingProps {
    rating: number | null;
    onChange: (nextRating: number | null) => void;
    disabled?: boolean;
    sizeClass?: string;
}

export default function StarRating({
    rating,
    onChange,
    disabled = false,
    sizeClass = "w-7 h-7 sm:w-8 sm:h-8",
}: StarRatingProps) {
    const [hoverRating, setHoverRating] = useState<number>(0);

    const activeValue = hoverRating > 0 ? hoverRating : (rating ?? 0);
    const isHovering = hoverRating > 0;

    return (
        <div
            className="inline-flex items-center gap-1 select-none"
            onMouseLeave={() => setHoverRating(0)}
        >
            {[1, 2, 3, 4, 5].map((starIndex) => {
                const halfValue = starIndex - 0.5;
                const fullValue = starIndex;

                let fillPercent = "0%";
                if (activeValue >= fullValue) {
                    fillPercent = "100%";
                } else if (activeValue >= halfValue) {
                    fillPercent = "50%";
                }

                const activeColor = isHovering ? "text-[#F5C518]" : "text-[#D4AF37]";

                return (
                    <div key={starIndex} className={`relative ${sizeClass}`}>
                        {/* Base unfilled star (white/greyish) */}
                        <FaStar className="w-full h-full text-[#D6D3CD]/35 transition-colors" />

                        {/* Filled overlay (50% or 100%) */}
                        <div
                            className="absolute inset-y-0 left-0 overflow-hidden pointer-events-none transition-all duration-100"
                            style={{ width: fillPercent }}
                        >
                            <FaStar className={`${sizeClass} max-w-none ${activeColor}`} />
                        </div>

                        {/* Left half click/hover zone */}
                        <button
                            type="button"
                            disabled={disabled}
                            aria-label={`Rate ${halfValue} stars`}
                            onMouseEnter={() => setHoverRating(halfValue)}
                            onFocus={() => setHoverRating(halfValue)}
                            onBlur={() => setHoverRating(0)}
                            onClick={() => onChange(rating === halfValue ? null : halfValue)}
                            className="absolute inset-y-0 left-0 w-1/2 cursor-pointer disabled:cursor-not-allowed bg-transparent"
                        />

                        {/* Right half click/hover zone */}
                        <button
                            type="button"
                            disabled={disabled}
                            aria-label={`Rate ${fullValue} stars`}
                            onMouseEnter={() => setHoverRating(fullValue)}
                            onFocus={() => setHoverRating(fullValue)}
                            onBlur={() => setHoverRating(0)}
                            onClick={() => onChange(rating === fullValue ? null : fullValue)}
                            className="absolute inset-y-0 right-0 w-1/2 cursor-pointer disabled:cursor-not-allowed bg-transparent"
                        />
                    </div>
                );
            })}
        </div>
    );
}
