"use client";

import NextImage from "next/image";
import UserIcon from "@/icons/UserIcon";
import { Camera, Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ProfileSettingsData {
    username: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    xHandle: string | null;
    bio: string | null;
    website: string | null;
    profileImage: string | null;
}

async function compressImageToDataUrl(file: File): Promise<string> {
    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("Could not read selected image"));
            image.src = objectUrl;
        });

        const maxSize = 360;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas not supported");

        ctx.drawImage(img, 0, 0, width, height);
        return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

export default function AccountSettingsForm({ initial }: { initial: ProfileSettingsData }) {
    const router = useRouter();
    const [form, setForm] = useState({
        firstName: initial.firstName ?? "",
        lastName: initial.lastName ?? "",
        email: initial.email ?? "",
        xHandle: initial.xHandle ?? "",
        website: initial.website ?? "",
        bio: initial.bio ?? "",
        profileImage: initial.profileImage ?? "",
    });
    const [saving, setSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        if (statusMessage) setStatusMessage(null);
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImageToDataUrl(file);
            setForm((prev) => ({ ...prev, profileImage: compressed }));
            setStatusMessage(null);
        } catch (err) {
            setStatusMessage({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to process image",
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setStatusMessage(null);

        try {
            const res = await fetch("/api/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) {
                setStatusMessage({ type: "error", text: data.error || "Failed to save changes" });
                return;
            }
            setStatusMessage({ type: "success", text: "Account settings saved successfully!" });
            router.refresh();
        } catch {
            setStatusMessage({ type: "error", text: "Something went wrong while saving changes." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
            {/* Profile Picture Card */}
            <div className="bg-[#14171F]/90 border border-[#D4AF37]/20 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="relative w-24 h-24 rounded-full bg-[#1B1F2A] border-2 border-[#D4AF37]/45 overflow-hidden flex items-center justify-center shrink-0">
                    {form.profileImage ? (
                        <NextImage
                            src={form.profileImage}
                            alt={initial.username}
                            fill
                            sizes="96px"
                            unoptimized
                            className="object-cover"
                        />
                    ) : (
                        <UserIcon size={44} />
                    )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-3">
                    <div>
                        <h2 className="text-sm font-semibold text-[#F5F2EB] uppercase tracking-wider">
                            Profile Picture
                        </h2>
                        <p className="text-xs text-[#A19B8F] mt-0.5">
                            Upload a photo or paste an image URL.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex items-center gap-2 bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] text-xs font-bold px-3.5 py-2 rounded-md cursor-pointer transition-colors">
                            <Camera className="w-4 h-4" />
                            <span>Change Photo</span>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                            />
                        </label>

                        {form.profileImage && (
                            <button
                                type="button"
                                onClick={() => setForm((prev) => ({ ...prev, profileImage: "" }))}
                                className="inline-flex items-center gap-1.5 bg-[#1B1F2A] hover:bg-[#7F1D1D] text-[#F5F2EB] border border-white/10 text-xs font-semibold px-3 py-2 rounded-md cursor-pointer transition-colors"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                            </button>
                        )}
                    </div>

                    <input
                        type="url"
                        name="profileImage"
                        value={form.profileImage.startsWith("data:") ? "" : form.profileImage}
                        onChange={handleChange}
                        placeholder="Or paste image URL (https://...)"
                        className="w-full text-xs sm:text-sm px-3 py-2 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                </div>
            </div>

            {/* Account Details Form */}
            <div className="bg-[#14171F]/90 border border-[#D4AF37]/20 rounded-lg p-5 sm:p-6 flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label
                            htmlFor="firstName"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                        >
                            First Name
                        </label>
                        <input
                            id="firstName"
                            name="firstName"
                            type="text"
                            value={form.firstName}
                            onChange={handleChange}
                            placeholder="Enter first name"
                            className="w-full text-sm px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="lastName"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                        >
                            Last Name
                        </label>
                        <input
                            id="lastName"
                            name="lastName"
                            type="text"
                            value={form.lastName}
                            onChange={handleChange}
                            placeholder="Enter last name"
                            className="w-full text-sm px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label
                            htmlFor="email"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                        >
                            Gmail / Email
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            value={form.email}
                            onChange={handleChange}
                            placeholder="yourname@gmail.com"
                            className="w-full text-sm px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="xHandle"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                        >
                            X Account
                        </label>
                        <div className="flex items-center bg-[#0E1118] border border-white/10 rounded-md focus-within:ring-2 focus-within:ring-[#D4AF37]">
                            <span className="pl-3.5 text-sm text-[#A19B8F] select-none">@</span>
                            <input
                                id="xHandle"
                                name="xHandle"
                                type="text"
                                value={form.xHandle}
                                onChange={handleChange}
                                placeholder="username"
                                className="w-full text-sm px-2 py-2.5 bg-transparent text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="website"
                        className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider mb-1.5"
                    >
                        Website
                    </label>
                    <input
                        id="website"
                        name="website"
                        type="text"
                        value={form.website}
                        onChange={handleChange}
                        placeholder="https://yourwebsite.com"
                        className="w-full text-sm px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                </div>

                <div>
                    <div className="flex justify-between items-center mb-1.5">
                        <label
                            htmlFor="bio"
                            className="block text-xs font-semibold text-[#A19B8F] uppercase tracking-wider"
                        >
                            Bio
                        </label>
                        <span className="text-[11px] text-[#7B776E]">{form.bio.length}/500</span>
                    </div>
                    <textarea
                        id="bio"
                        name="bio"
                        rows={4}
                        maxLength={500}
                        value={form.bio}
                        onChange={handleChange}
                        placeholder="Tell other cinephiles about your favorite films, genres, or directors..."
                        className="w-full text-sm px-3.5 py-2.5 bg-[#0E1118] border border-white/10 rounded-md text-[#F5F2EB] placeholder-[#7B776E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] resize-y"
                    />
                </div>

                {statusMessage && (
                    <div
                        className={`rounded-md px-3.5 py-2.5 text-xs sm:text-sm font-medium border ${
                            statusMessage.type === "success"
                                ? "bg-[#10B981]/15 border-[#10B981]/40 text-[#34D399]"
                                : "bg-[#E11D48]/15 border-[#E11D48]/40 text-[#FB7185]"
                        }`}
                    >
                        {statusMessage.text}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <Link
                        href={`/profile/${initial.username}`}
                        className="text-xs sm:text-sm text-[#A19B8F] hover:text-[#D4AF37] transition-colors"
                    >
                        ← Back to Profile
                    </Link>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] font-bold px-5 py-2.5 rounded-md text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50 shadow-[0_4px_20px_rgba(212,175,55,0.25)]"
                    >
                        <Check className="w-4 h-4" />
                        <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
                    </button>
                </div>
            </div>
        </form>
    );
}
