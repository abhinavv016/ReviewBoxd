"use client";

import CrossIcons from "@/icons/crossIcon";
import { Checkbox } from "@/components/ui/checkbox";
import PasswordInput from "@/components/ui/PasswordInput";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { motion } from "framer-motion";
import { ArrowLeft, MailCheck } from "lucide-react";

interface AccountProps {
    onClose: () => void;
}

type SignupStep = "details" | "verify";

const EMAIL_PATTERN =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,30}$/;

export default function CreateAccount({ onClose }: AccountProps) {
    const [form, setForm] = useState({ username: "", email: "", password: "" });
    const [step, setStep] = useState<SignupStep>("details");
    const [otpCode, setOtpCode] = useState("");
    const [verificationToken, setVerificationToken] = useState("");
    const [resendCooldown, setResendCooldown] = useState(0);
    const [loading, setLoading] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setErrorMessage(null);
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
    };

    const validateDetailsLocally = () => {
        const normalizedEmail = form.email.trim().toLowerCase();
        const trimmedUsername = form.username.trim();

        if (!EMAIL_PATTERN.test(normalizedEmail)) {
            return "Please enter a valid email address.";
        }
        if (!USERNAME_PATTERN.test(trimmedUsername)) {
            return "Username must be 3-30 characters (letters, numbers, _, ., - only).";
        }
        if (form.password.length < 6) {
            return "Password must be at least 6 characters.";
        }
        if (!termsAccepted) {
            return "Please accept the Terms of Service to continue.";
        }
        return null;
    };

    const requestVerificationCode = async () => {
        setErrorMessage(null);
        setStatusMessage(null);

        const localError = validateDetailsLocally();
        if (localError) {
            setErrorMessage(localError);
            return;
        }

        try {
            setLoading(true);
            const res = await fetch("/api/auth/signup/send-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: form.email.trim().toLowerCase(),
                    username: form.username.trim(),
                    password: form.password,
                    termsAccepted,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorMessage(data?.message || data?.error || "Unable to send verification code.");
                return;
            }

            setVerificationToken(data.verificationToken);
            setOtpCode("");
            setStep("verify");
            setResendCooldown(30);
            setStatusMessage(
                data?.message || `Verification code sent to ${form.email.trim().toLowerCase()}.`
            );
        } catch (err: unknown) {
            console.error(err);
            setErrorMessage("Network error while sending verification code.");
        } finally {
            setLoading(false);
        }
    };

    const handleSendCodeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await requestVerificationCode();
    };

    const handleVerifyAndCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setStatusMessage(null);

        const cleanCode = otpCode.replace(/\D/g, "").slice(0, 6);
        if (cleanCode.length !== 6) {
            setErrorMessage("Please enter the 6-digit verification code sent to your email.");
            return;
        }

        try {
            setLoading(true);
            const trimmedUsername = form.username.trim();
            const normalizedEmail = form.email.trim().toLowerCase();

            const res = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: trimmedUsername,
                    email: normalizedEmail,
                    password: form.password,
                    termsAccepted,
                    code: cleanCode,
                    verificationToken,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorMessage(data?.message || data?.error || "Verification failed.");
                return;
            }

            await signIn("credentials", {
                username: trimmedUsername,
                password: form.password,
                redirect: false,
            });

            onClose();
            window.location.reload();
        } catch (err: unknown) {
            console.error(err);
            setErrorMessage("Something went wrong while verifying your account.");
        } finally {
            setLoading(false);
        }
    };

    const inputClasses =
        "w-full text-sm font-medium px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]";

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

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-1">
                    {step === "details" ? "Join Reviewboxd" : "Verify your email"}
                </h2>
                <p className="text-xs text-[#A19B8F] mb-5">
                    {step === "details"
                        ? "Only verified email addresses can create an account."
                        : `Enter the 6-digit code sent to ${form.email.trim().toLowerCase()}`}
                </p>

                {errorMessage && (
                    <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                        {errorMessage}
                    </div>
                )}

                {statusMessage && !errorMessage && (
                    <div className="mb-4 flex items-center gap-2 rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-2.5 text-xs text-[#F5F2EB]">
                        <MailCheck size={15} className="shrink-0 text-[#D4AF37]" />
                        <span>{statusMessage}</span>
                    </div>
                )}

                {step === "details" ? (
                    <form className="flex flex-col gap-4" onSubmit={handleSendCodeSubmit}>
                        <div>
                            <label
                                htmlFor="signup-email"
                                className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1"
                            >
                                Email address
                            </label>
                            <input
                                type="email"
                                name="email"
                                id="signup-email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                autoComplete="email"
                                className={inputClasses}
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="signup-username"
                                className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1"
                            >
                                Username
                            </label>
                            <input
                                type="text"
                                name="username"
                                id="signup-username"
                                value={form.username}
                                onChange={handleChange}
                                placeholder="moviebuff_01"
                                autoComplete="username"
                                minLength={3}
                                maxLength={30}
                                className={inputClasses}
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="signup-password"
                                className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1"
                            >
                                Password
                            </label>
                            <PasswordInput
                                id="signup-password"
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                minLength={6}
                                placeholder="At least 6 characters"
                                inputClassName="text-sm font-medium pl-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                                required
                            />
                        </div>

                        <div className="flex items-start gap-2.5 mt-1">
                            <div className="pt-0.5">
                                <Checkbox
                                    id="terms"
                                    checked={termsAccepted}
                                    onCheckedChange={(checked) => {
                                        setErrorMessage(null);
                                        setTermsAccepted(Boolean(checked));
                                    }}
                                />
                            </div>
                            <label
                                htmlFor="terms"
                                className="text-xs text-[#A19B8F] leading-snug cursor-pointer"
                            >
                                I accept the{" "}
                                <span className="text-[#D4AF37] hover:underline">
                                    Terms of Service
                                </span>{" "}
                                and consent to the use of my personal data.
                            </label>
                        </div>

                        <div className="flex flex-col gap-3 mt-3">
                            <button
                                type="submit"
                                className="w-full bg-[#D4AF37] hover:bg-[#E5C158] py-2.5 px-4 text-[#0A0B0F] font-bold rounded-md shadow transition-colors cursor-pointer text-sm disabled:opacity-60"
                                disabled={loading}
                            >
                                {loading ? "SENDING CODE..." : "SEND VERIFICATION CODE"}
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
                                <span>Sign up with Google</span>
                            </button>
                        </div>
                    </form>
                ) : (
                    <form className="flex flex-col gap-4" onSubmit={handleVerifyAndCreate}>
                        <div>
                            <label
                                htmlFor="signup-otp"
                                className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                            >
                                6-Digit Verification Code
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                id="signup-otp"
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) => {
                                    setErrorMessage(null);
                                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                                }}
                                placeholder="000000"
                                className="w-full text-center text-2xl font-bold tracking-[0.5em] px-3.5 py-3 bg-[#0E1118] border border-white/15 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D4AF37] text-[#F5F2EB]"
                                required
                                autoFocus
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-[#D4AF37] hover:bg-[#E5C158] py-2.5 px-4 text-[#0A0B0F] font-bold rounded-md shadow transition-colors cursor-pointer text-sm disabled:opacity-60"
                            disabled={loading}
                        >
                            {loading ? "VERIFYING..." : "VERIFY & CREATE ACCOUNT"}
                        </button>

                        <div className="flex items-center justify-between text-xs text-[#A19B8F] pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setStep("details");
                                    setErrorMessage(null);
                                    setStatusMessage(null);
                                }}
                                className="inline-flex items-center gap-1 hover:text-[#F5F2EB] transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Edit details</span>
                            </button>

                            <button
                                type="button"
                                disabled={loading || resendCooldown > 0}
                                onClick={() => void requestVerificationCode()}
                                className="text-[#D4AF37] hover:underline disabled:text-[#7B776E] disabled:no-underline cursor-pointer"
                            >
                                {resendCooldown > 0
                                    ? `Resend in ${resendCooldown}s`
                                    : "Resend code"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </motion.div>
    );

    if (typeof document === "undefined") return null;
    return createPortal(modal, document.body);
}
