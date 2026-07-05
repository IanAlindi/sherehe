import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

const SITE_URL = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "SHEREHE — Kenya's live events, mapped",
  description:
    "A premium, map-first guide to concerts, festivals, nightlife and fun events across Kenya — with verified ticket links and prices.",
  applicationName: "Sherehe",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Sherehe" },
  openGraph: {
    type: "website",
    siteName: "Sherehe",
    title: "SHEREHE — Kenya's live events, mapped",
    description:
      "Concerts, festivals, nightlife and fun events near you across Kenya — mapped, with verified ticket links.",
    images: [{ url: "/api/og", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#141414",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <PwaRegister />
        <Analytics />
      </body>
    </html>
  );
}
