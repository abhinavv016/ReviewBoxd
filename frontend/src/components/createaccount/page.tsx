"use client";

import CrossIcons from "@/icons/crossIcon";
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { createPortal } from "react-dom";
import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { motion } from "framer-motion";

interface AccountProps {
    onClose: () => void;
}

export default function CreateAccount({ onClose }: AccountProps) {
    const [form, setForm] = useState({ username: "", email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();

        try {
            setLoading(true);
            const res = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) {
                alert(data?.error || data?.message || "Something went wrong!");
                return;
            }
            alert(data?.message || "Account created successfully!");
            onClose();
        } catch (err: unknown) {
            console.error(err);
            alert("Something went wrong!");
        } finally {
            setLoading(false);
        }
    };

    const modal = (
        <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0A0B0F]/80 p-4 backdrop-blur-sm"
            key="modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleOverlayClick}
        >
            <div className="w-full max-w-md bg-[#14171F] border border-[#D4AF37]/25 p-6 sm:p-7 rounded-xl shadow-2xl relative text-[#F5F2EB] max-h-[92vh] overflow-y-auto">
                {/* Close Button */}
                <button
                    type="button"
                    className="absolute top-4 right-4 text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer p-1"
                    onClick={onClose}
                    aria-label="Close"
                >
                    <CrossIcons />
                </button>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-5">
                    Join Reviewboxd
                </h2>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="email" className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1">
                            Email address
                        </label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            value={form.email}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="username" className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1">
                            Username
                        </label>
                        <input
                            type="text"
                            name="username"
                            id="username"
                            value={form.username}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1">
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            value={form.password}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                            required
                        />
                    </div>

                    <div className="flex items-start gap-2.5 mt-1">
                        <div className="pt-0.5">
                            <Checkbox
                                id="terms"
                                checked={termsAccepted}
                                onCheckedChange={(checked) => setTermsAccepted(Boolean(checked))}
                            />
                        </div>
                        <label htmlFor="terms" className="text-xs text-[#A19B8F] leading-snug cursor-pointer">
                            I accept the{" "}
                            <span className="text-[#D4AF37] hover:underline">Terms of Service</span>{" "}
                            and consent to the use of my personal data.
                        </label>
                    </div>

                    <div className="flex flex-col gap-3 mt-3">
                        <button
                            type="submit"
                            className="w-full bg-[#D4AF37] hover:bg-[#E5C158] py-2.5 px-4 text-[#0A0B0F] font-bold rounded-md shadow transition-colors cursor-pointer text-sm"
                            disabled={loading}
                        >
                            {loading ? "CREATING ACCOUNT..." : "SIGN UP"}
                        </button>

                        <div className="flex items-center my-1">
                            <div className="flex-1 h-px bg-white/10"></div>
                            <span className="px-3 text-xs text-[#7B776E]">OR</span>
                            <div className="flex-1 h-px bg-white/10"></div>
                        </div>

                        <button
                            type="button"
                            onClick={() => signIn("google", {
                                prompt: "select_account",
                                callbackUrl: "/",
                                redirect: true
                            })}
                            className="flex items-center justify-center gap-2.5 w-full py-2.5 px-4 bg-[#F5F2EB] hover:bg-white text-[#0A0B0F] font-semibold rounded-md shadow transition-colors cursor-pointer text-sm"
                        >
                            <FcGoogle size={22} />
                            <span>Sign up with Google</span>
                        </button>
                    </div>
                </form>
            </div>
        </motion.div>
    );

    if (typeof document === "undefined") return null;
    return createPortal(modal, document.body);
}