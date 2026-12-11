"use client";

import Image from "next/image";
import OptionsIcon from "@/icons/OptionsIcon";
import { Check, Copy, Download, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ProfileOptionsMenuProps {
    username: string;
    displayName?: string;
}

export default function ProfileOptionsMenu({
    username,
    displayName,
}: ProfileOptionsMenuProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [qrDataUrl, setQrDataUrl] = useState<string>("");
    const [profileUrl, setProfileUrl] = useState<string>("");
    const menuRef = useRef<HTMLDivElement | null>(null);

    const getProfileUrl = () => {
        const origin =
            typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        return `${origin}/profile/${encodeURIComponent(username)}`;
    };

    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
                setQrModalOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const handleCopyLink = async () => {
        const url = getProfileUrl();
        setProfileUrl(url);
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => {
                setCopied(false);
                setMenuOpen(false);
            }, 1400);
        } catch (err) {
            console.error("Failed to copy profile link:", err);
        }
    };

    const handleOpenQrModal = async () => {
        const url = getProfileUrl();
        setProfileUrl(url);
        setMenuOpen(false);
        setQrModalOpen(true);

        try {
            const dataUrl = await QRCode.toDataURL(url, {
                width: 260,
                margin: 2,
                color: {
                    dark: "#0A0B0F",
                    light: "#F5F2EB",
                },
            });
            setQrDataUrl(dataUrl);
        } catch (err) {
            console.error("Failed to generate QR code:", err);
        }
    };

    const qrModal = qrModalOpen ? (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) setQrModalOpen(false);
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0A0B0F]/80 p-4 backdrop-blur-sm"
        >
            <div className="w-full max-w-sm bg-[#14171F] border border-[#D4AF37]/30 rounded-xl shadow-2xl p-6 text-[#F5F2EB] relative flex flex-col items-center text-center">
                <button
                    type="button"
                    aria-label="Close QR modal"
                    onClick={() => setQrModalOpen(false)}
                    className="absolute top-3.5 right-3.5 text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer p-1"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-lg font-bold text-[#F5F2EB]">
                    {displayName || username}
                </h2>
                <p className="text-xs text-[#A19B8F] mt-0.5">
                    Scan QR code to open @{username}&apos;s profile
                </p>

                <div className="mt-5 p-3 rounded-xl bg-[#F5F2EB] border-2 border-[#D4AF37]/50 shadow-lg">
                    {qrDataUrl ? (
                        <Image
                            src={qrDataUrl}
                            alt={`QR code for ${username}'s profile`}
                            width={224}
                            height={224}
                            unoptimized
                            className="w-52 h-52 sm:w-56 sm:h-56 block rounded"
                        />
                    ) : (
                        <div className="w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center text-xs text-[#0A0B0F]">
                            Generating QR...
                        </div>
                    )}
                </div>

                <div className="mt-4 w-full truncate rounded-md bg-[#0E1118] border border-white/10 px-3 py-1.5 text-[11px] text-[#A19B8F]">
                    {profileUrl}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 w-full">
                    <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#1B1F2A] hover:bg-[#242A38] border border-white/15 text-xs font-semibold text-[#F5F2EB] py-2 px-3 rounded-md cursor-pointer transition-colors"
                    >
                        {copied ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                                <span className="text-[#10B981]">Copied!</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                                <span>Copy Link</span>
                            </>
                        )}
                    </button>

                    <a
                        href={qrDataUrl || "#"}
                        download={`${username}-reviewboxd-qr.png`}
                        className={`inline-flex items-center justify-center gap-1.5 bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A0B0F] text-xs font-bold py-2 px-3 rounded-md transition-colors ${
                            !qrDataUrl ? "opacity-50 pointer-events-none" : ""
                        }`}
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download QR</span>
                    </a>
                </div>
            </div>
        </div>
    ) : null;

    return (
        <div ref={menuRef} className="relative inline-flex items-center">
            <button
                type="button"
                aria-label="Profile options"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-6 h-6 rounded-full bg-[#1B1F2A] border border-white/15 hover:border-[#D4AF37] flex items-center justify-center text-[#A19B8F] hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
                <OptionsIcon size={24} />
            </button>

            {menuOpen && (
                <div className="absolute left-0 top-9 z-40 w-48 rounded-lg bg-[#14171F] border border-[#D4AF37]/25 shadow-2xl py-1 text-xs sm:text-sm text-[#F5F2EB]">
                    <button
                        type="button"
                        onClick={handleCopyLink}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#1E2330] hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
                    >
                        {copied ? (
                            <>
                                <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                                <span className="text-[#10B981] font-medium">Copied!</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4 text-[#D4AF37] shrink-0" />
                                <span>Copy Profile Link</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handleOpenQrModal}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#1E2330] hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
                    >
                        <QrCode className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        <span>Generate QR Code</span>
                    </button>
                </div>
            )}

            {typeof document !== "undefined" && qrModal ? createPortal(qrModal, document.body) : null}
        </div>
    );
}
