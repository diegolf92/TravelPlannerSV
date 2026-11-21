import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
import { SessionHydrationGate } from "@/components/providers/session-hydration-gate";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Kai — AI guided by real locals",
  description:
    "Plan your trip to El Salvador with AI shaped by real local guides, surfers, baristas, and neighbors.",
  icons: {
    icon: "/brand/kai-isotipo-lime.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#162542",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} h-full`}
    >
      <body className="min-h-full bg-navy text-pale antialiased selection:bg-lime selection:text-navy">
        <AppShell>
          <SessionHydrationGate>{children}</SessionHydrationGate>
        </AppShell>
      </body>
    </html>
  );
}
