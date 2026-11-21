import { ConversationalInput } from "@/components/home/conversational-input";
import { DestinationGrid } from "@/components/home/destination-grid";
import { Hero } from "@/components/home/hero";
import { MobileHeader } from "@/components/layout/mobile-header";
import { Sidebar } from "@/components/layout/sidebar";

export default function Home() {
  return (
    <div className="flex min-h-screen w-full bg-pale">
      <Sidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <MobileHeader />

        <main className="flex-1">
          <div className="mx-auto w-full max-w-5xl space-y-10 px-4 py-8 sm:px-6 lg:px-10 lg:py-14">
            <Hero />
            <ConversationalInput />
            <DestinationGrid />
          </div>
        </main>
      </div>
    </div>
  );
}
