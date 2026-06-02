import "./globals.css";
import "@/styles/dashboard.css";

import type { Metadata, Viewport } from "next";
import { Rajdhani, Space_Grotesk } from "next/font/google";
import DevServiceWorkerCleanup from "@/components/system/DevServiceWorkerCleanup";

const bodyFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
});

const headingFont = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "ResQ",
  applicationName: "ResQ",
  description:
    "AI-powered disaster management platform for command centers, volunteer coordination, and offline-ready emergency reporting.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#050816",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${headingFont.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#050816] font-sans text-white antialiased">
        <DevServiceWorkerCleanup />
        {children}
      </body>
    </html>
  );
}
