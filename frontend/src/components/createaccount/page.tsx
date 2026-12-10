"use client";

import CrossIcons from "@/icons/crossIcon";
import { Checkbox } from "@/components/ui/checkbox";
import axios from "axios";
import { useState } from "react";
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
            const res = await axios.post("/api/auth/signup", form);
            alert(res.data?.message || "Account created successfully!");
            onClose();
        } catch (err: unknown) {
            console.error(err);
            if (axios.isAxiosError(err) && err.response?.data?.error) {
                alert(err.response.data.error);
            } else {
                alert("Something went wrong!");
            }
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
            <div className="w-full max-w-md bg-[#2C3440] border border-white/15 p-6 sm:p-7 rounded-xl shadow-2xl relative text-white max-h-[92vh] overflow-y-auto">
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
                    Join Reviewboxd
                </h2>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Email address
                        </label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            value={form.email}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#1E252F] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#04AB1D] text-white"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="username" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Username
                        </label>
                        <input
                            type="text"
                            name="username"
                            id="username"
                            value={form.username}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#1E252F] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#04AB1D] text-white"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            value={form.password}
                            onChange={handleChange}
                            className="w-full text-sm font-medium px-3.5 py-2.5 bg-[#1E252F] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#04AB1D] text-white"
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
                        <label htmlFor="terms" className="text-xs text-slate-400 leading-snug cursor-pointer">
                            I accept the{" "}
                            <span className="text-white hover:underline">Terms of Service</span>{" "}
                            and consent to the use of my personal data.
                        </label>
                    </div>

                    <div className="flex flex-col gap-3 mt-3">
                        <button
                            type="submit"
                            className="w-full bg-[#04AB1D] hover:bg-[#008814] py-2.5 px-4 text-white font-bold rounded-md shadow transition-colors cursor-pointer text-sm"
                            disabled={loading}
                        >
                            {loading ? "CREATING ACCOUNT..." : "SIGN UP"}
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
                            <span>Sign up with Google</span>
                        </button>
                    </div>
                </form>
            </div>
        </motion.div>
    );
}