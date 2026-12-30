"use client";

import CrossIcons from "@/icons/crossIcon";
import PasswordInput from "@/components/ui/PasswordInput";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { FcGoogle } from "react-icons/fc";

interface LoginFormProps {
    onClose: () => void;
}

export default function LoginForm({ onClose }: LoginFormProps) {
    const [form, setForm] = useState({ username: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setErrorMessage(null);
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setErrorMessage(null);
        try {
            setLoading(true);

            const res = await signIn("credentials", {
                username: form.username.trim(),
                password: form.password,
                redirect: false,
            });

            if (res?.error) {
                setErrorMessage(res.error || "Invalid username or password");
                return;
            }

            onClose();
            window.location.reload();
        } catch (err) {
            console.error(err);
            setErrorMessage("Something went wrong while signing in.");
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
            <div className="w-full max-w-md bg-[#14171F] border border-[#D4AF37]/25 p-6 sm:p-7 rounded-xl shadow-2xl relative text-[#F5F2EB]">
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
                    Sign In
                </h2>

                {errorMessage && (
                    <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                        {errorMessage}
                    </div>
                )}

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    <div>
                        <label
                            htmlFor="login-username"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1"
                        >
                            Username
                        </label>
                        <input
                            type="text"
                            id="login-username"
                            name="username"
                            autoComplete="username"
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                            value={form.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label
                                htmlFor="login-password"
                                className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider"
                            >
                                Password
                            </label>
                            <span className="text-xs text-[#D4AF37] hover:underline cursor-pointer">
                                Forgotten?
                            </span>
                        </div>
                        <PasswordInput
                            id="login-password"
                            name="password"
                            autoComplete="current-password"
                            value={form.password}
                            onChange={handleChange}
                            inputClassName="text-sm font-medium pl-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                            required
                        />
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                        <button
                            type="submit"
                            className="w-full bg-[#D4AF37] hover:bg-[#E5C158] py-2.5 px-4 text-[#0A0B0F] font-bold rounded-md shadow transition-colors cursor-pointer text-sm disabled:opacity-60"
                            disabled={loading}
                        >
                            {loading ? "SIGNING IN..." : "SIGN IN"}
                        </button>

                        <div className="flex items-center my-1">
                            <div className="flex-1 h-px bg-white/10"></div>
                            <span className="px-3 text-xs text-[#7B776E]">OR</span>
                            <div className="flex-1 h-px bg-white/10"></div>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                signIn(
                                    "google",
                                    { callbackUrl: "/", redirect: true },
                                    { prompt: "select_account" }
                                )
                            }
                            className="flex items-center justify-center gap-2.5 w-full py-2.5 px-4 bg-[#F5F2EB] hover:bg-white text-[#0A0B0F] font-semibold rounded-md shadow transition-colors cursor-pointer text-sm"
                        >
                            <FcGoogle size={22} />
                            <span>Sign in with Google</span>
                        </button>
                    </div>
                </form>
            </div>
        </motion.div>
    );

    if (typeof document === "undefined") return null;
    return createPortal(modal, document.body);
}
