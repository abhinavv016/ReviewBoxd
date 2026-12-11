"use client"
import React, { useState } from "react";
import CreateAccount from "@/components/createaccount/page";
import { AnimatePresence } from "framer-motion";

export default function CreateAccountTrigger() {
    const [isAccountVisible, setIsAccountVisible] = useState(false);
    const handleCreateClick = () => setIsAccountVisible(true);
    const handleCloseClick = () => setIsAccountVisible(false);

    return (
        <>
            <span
                className="text-[#F5F2EB] hover:text-[#D4AF37] transition-colors cursor-pointer"
                onClick={handleCreateClick}
            >
                CREATE ACCOUNT
            </span>
            <AnimatePresence>
                {isAccountVisible && <CreateAccount onClose={handleCloseClick} />}
            </AnimatePresence>
        </>
    );
}