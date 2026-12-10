"use client";

import CrossIcons from "@/icons/crossIcon";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { FcGoogle } from "react-icons/fc";

interface LoginFormProps {
    onClose: () => void;
}

export default function LoginForm({ onClose }: LoginFormProps) {
    const [form, setForm] = useState({ username: "", password: "" });
    const [loading, setLoading] = useState(false);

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

            const res = await signIn("credentials", {
                username: form.username,
                password: form.password,
                redirect: true,
                callbackUrl: "/"
            });

            if (res?.error) {
                alert(res.error || "Invalid username or password");
            } else {
                alert("Signed in successfully!");
                onClose();
            }
        } catch (err) {
            console.error(err);
            alert("Something went wrong!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            key="modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleOverlayClick}
        >
            <div className="w-full max-w-md bg-[#2C3440] border border-white/15 p-6 sm:p-7 rounded-xl shadow-2xl relative text-white">
                {/* Close Button */}
                <button
                    type="button"
                    className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                    onClick={onClose}
                    aria-label="Close"
                >
                    <CrossIcons />
                </button>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-5">
                    Sign In
                </h2>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="username" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Username
                        </label>
                        <input
                            type="text"
                            id="username"
                            name="username"
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#1E252F] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#04AB1D] text-white"
                            value={form.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label htmlFor="password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                Password
                            </label>
                            <span className="text-xs text-[#04AB1D] hover:underline cursor-pointer">
                                Forgotten?
                            </span>
                        </div>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#1E252F] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#04AB1D] text-white"
                            value={form.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                        <button
                            type="submit"
                            className="w-full bg-[#04AB1D] hover:bg-[#008814] py-2.5 px-4 text-white font-bold rounded-md shadow transition-colors cursor-pointer text-sm"
                            disabled={loading}
                        >
                            {loading ? "SIGNING IN..." : "SIGN IN"}
                        </button>

                        <div className="flex items-center my-1">
                            <div className="flex-1 h-px bg-white/10"></div>
                            <span className="px-3 text-xs text-slate-400">OR</span>
                            <div className="flex-1 h-px bg-white/10"></div>
                        </div>

                        <button
                            type="button"
                            onClick={() => signIn("google", {
                                prompt: "select_account",
                                callbackUrl: "/",
                                redirect: true
                            })}
                            className="flex items-center justify-center gap-2.5 w-full py-2.5 px-4 bg-white hover:bg-gray-100 text-black font-semibold rounded-md shadow transition-colors cursor-pointer text-sm"
                        >
                            <FcGoogle size={22} />
                            <span>Sign in with Google</span>
                        </button>
                    </div>
                </form>
            </div>
        </motion.div>
    );
}