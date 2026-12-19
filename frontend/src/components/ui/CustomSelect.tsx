"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption<T extends string = string> {
    value: T;
    label: string;
}

interface CustomSelectProps<T extends string = string> {
    value: T;
    onChange: (value: T) => void;
    options: readonly CustomSelectOption<T>[];
    ariaLabel?: string;
    className?: string;
}

export default function CustomSelect<T extends string = string>({
    value,
    onChange,
    options,
    ariaLabel,
    className = "",
}: CustomSelectProps<T>) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const listboxId = useId();

    const selectedOption = options.find((opt) => opt.value === value) || options[0];

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div ref={containerRef} className={`relative inline-block ${className}`}>
            <button
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={listboxId}
                onClick={() => setOpen((prev) => !prev)}
                className={`inline-flex items-center justify-between gap-2.5 rounded-lg bg-[#14171F] border px-3 py-1.5 text-xs sm:text-sm font-medium text-[#F5F2EB] transition-all cursor-pointer shadow-sm ${
                    open
                        ? "border-[#D4AF37] ring-1 ring-[#D4AF37]/40"
                        : "border-[#D4AF37]/25 hover:border-[#D4AF37]/60"
                }`}
            >
                <span className="truncate">{selectedOption?.label}</span>
                <ChevronDown
                    size={14}
                    className={`text-[#D4AF37] shrink-0 transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div
                    id={listboxId}
                    role="listbox"
                    aria-label={ariaLabel}
                    className="absolute right-0 mt-1.5 min-w-[170px] rounded-xl bg-[#11141C]/95 backdrop-blur-md border border-[#D4AF37]/30 shadow-[0_14px_34px_rgba(0,0,0,0.8),0_0_16px_rgba(212,175,55,0.1)] p-1.5 z-50"
                >
                    {options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors cursor-pointer ${
                                    isSelected
                                        ? "bg-[#D4AF37]/15 text-[#D4AF37] font-semibold"
                                        : "text-[#D7D2C8] hover:bg-[#1C212E] hover:text-[#F5F2EB]"
                                }`}
                            >
                                <span>{opt.label}</span>
                                {isSelected && <Check size={14} className="shrink-0 text-[#D4AF37]" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
