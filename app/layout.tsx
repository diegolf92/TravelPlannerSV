import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SessionHydrationGate } from "@/components/providers/session-hydration-gate";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KAI — Travel Planner for El Salvador",
  description:
    "KAI is your AI travel companion for exploring El Salvador — plan trips, discover destinations, and travel with confidence.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-pale text-navy">
        <SessionHydrationGate>{children}</SessionHydrationGate>
      </body>
    </html>
  );
}
