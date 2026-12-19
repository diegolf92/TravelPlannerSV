"use client";

import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileHeader } from "@/components/layout/mobile-header";
import { BottomNav } from "@/components/layout/bottom-nav";
import { useKaiStore } from "@/lib/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const toastMessage = useKaiStore((s) => s.toastMessage);
  const pathname = usePathname();

  // The home page is full-screen, without the planner's navigation.
  if (pathname === "/" || pathname.startsWith("/admin")) return <>{children}</>;

  return (
    <div className="min-h-screen flex bg-navy text-pale overflow-x-clip">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col pb-[var(--kai-mobile-nav-h)] lg:pb-0">
        <MobileHeader />
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      <BottomNav />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-full bg-pale text-navy px-4 py-2.5 text-xs font-semibold shadow-xl border border-steel/40"
        >
          <span className="size-5 rounded-full bg-blue text-white inline-flex items-center justify-center shrink-0">
            <Check className="size-3" strokeWidth={2.5} />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
