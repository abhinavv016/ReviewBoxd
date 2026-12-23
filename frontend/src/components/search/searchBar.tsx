"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SearchBarProps {
    className?: string;
    onSearch?: () => void;
}

export default function SearchBar({ className, onSearch }: SearchBarProps) {
    const [query, setQuery] = useState("");
    const router = useRouter();

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && query.trim()) {
            router.push(`/search/${encodeURIComponent(query.trim())}`);
            if (onSearch) onSearch();
        }
    };

    return (
        <input
            type="text"
            placeholder="Search movies, actors..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className={className || "px-3.5 py-1.5 border border-[#D4AF37]/25 rounded-full text-[#F5F2EB] placeholder-[#7B776E] bg-[#14171F]/85 focus:bg-[#1B1F2A] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] w-32 sm:w-44 md:w-52 text-sm transition-all"}
        />
    );
}