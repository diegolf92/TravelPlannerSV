import type { Metadata } from "next";
import "@/components/home/home.css";
import { HomeHeader } from "@/components/home/home-header";
import { HomeHero } from "@/components/home/home-hero";
import { HomeManifesto } from "@/components/home/home-manifesto";
import { HomeExpand } from "@/components/home/home-expand";
import { HomeExperiences } from "@/components/home/home-experiences";
import { HomeHowItWorks } from "@/components/home/home-how-it-works";
import { HomeFinalCta } from "@/components/home/home-final-cta";
import { HomeFooter } from "@/components/home/home-footer";

export const metadata: Metadata = {
  title: "Kai — Plan El Salvador with people who live here",
  description:
    "Tell Kai what you love. Locals' knowledge turns it into a day-by-day plan with a map.",
};

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-navy text-pale overflow-x-clip">
      <HomeHeader />
      <main>
        <HomeHero />
        <HomeManifesto />
        <HomeExpand />
        <HomeExperiences />
        <HomeHowItWorks />
        <HomeFinalCta />
      </main>
      <HomeFooter />
    </div>
  );
}
