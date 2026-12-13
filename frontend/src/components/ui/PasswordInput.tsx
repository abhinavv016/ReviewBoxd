"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
    inputClassName?: string;
}

/**
 * Reusable password input with a built-in button to show or hide the entered password.
 */
export default function PasswordInput({
    inputClassName = "",
    className = "",
    disabled,
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={`relative w-full ${className}`}>
            <input
                {...props}
                type={visible ? "text" : "password"}
                disabled={disabled}
                className={`w-full pr-10 ${inputClassName}`}
            />
            <button
                type="button"
                onClick={() => setVisible((prev) => !prev)}
                disabled={disabled}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer disabled:opacity-50"
            >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
        </div>
    );
}
