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
            placeholder="Search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className={className || "px-3 py-1.5 border border-white/20 rounded-full text-white placeholder-slate-400 bg-white/10 focus:bg-white/20 focus:outline-none focus:ring-1 focus:ring-[#00E054] w-28 sm:w-36 md:w-44 text-sm transition-all"}
        />
    );
}