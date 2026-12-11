"use client"
import React, { useState } from "react";
import LoginForm from "@/components/login/page";
import { AnimatePresence } from "framer-motion";

export default function SignInTrigger() {
    const [isLoginVisible, setIsLoginVisible] = useState(false);

    const handleSignInClick = () => setIsLoginVisible(true);
    const handleCloseLogin = () => setIsLoginVisible(false);

    return (
        <>
            <div
                className="text-[#F5F2EB] hover:text-[#D4AF37] transition-colors cursor-pointer"
                onClick={handleSignInClick}
            >
                SIGN IN
            </div>
            <AnimatePresence>
                {isLoginVisible && <LoginForm onClose={handleCloseLogin} />}
            </AnimatePresence>
        </>
    );
}