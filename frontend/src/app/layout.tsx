import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Footer from "@/components/homePage/footer";
import { Providers } from "./providers";
import BackgroundWrapper from "@/components/background/backgroundWrapper";
import Navbar from "@/components/homePage/Navbar";
import RouteProgressBar from "@/components/ui/RouteProgressBar";

export const metadata: Metadata = {
  title: "Reviewboxd",
  description: "Letterboxd alternative with movies, series, and anime",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="relative min-h-screen bg-[#0A0B0F] text-[#F5F2EB] pb-20 sm:pb-14 overflow-x-clip" suppressHydrationWarning>
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <BackgroundWrapper>
          <Providers>
            <Navbar/>
            {children}
          </Providers>
        </BackgroundWrapper>
        <Footer />
      </body>
    </html>
  );
}