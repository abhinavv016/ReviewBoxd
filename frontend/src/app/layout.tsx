import type { Metadata } from "next";
import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import "./globals.css";
import Footer from "@/components/homePage/footer";
import { Providers } from "./providers";
import BackgroundWrapper from "@/components/background/backgroundWrapper";
import Navbar from "@/components/homePage/Navbar";
import RouteProgressBar from "@/components/ui/RouteProgressBar";
import { WinterSnowfall } from "@/components/theme/WinterEffects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reviewboxd - Track, Rate & Discover Cinema",
  description:
    "Track films and TV series you've watched, build your watchlist, rate with half-stars, log your cinema diary, and get AI-powered recommendations.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch {
    session = null;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="relative flex flex-col min-h-screen bg-[#0A0B0F] text-[#F5F2EB] overflow-x-clip" suppressHydrationWarning>
        <WinterSnowfall />
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <BackgroundWrapper>
          <Providers session={session}>
            <Navbar />
            {children}
          </Providers>
        </BackgroundWrapper>
        <Footer />
      </body>
    </html>
  );
}