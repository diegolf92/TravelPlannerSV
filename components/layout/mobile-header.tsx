"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { navItems } from "@/lib/nav-items";
import { Logo } from "./logo";

export function MobileHeader() {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <header className="flex h-16 items-center justify-between border-b border-navy/10 bg-white px-4">
        <Logo compact />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-navy/10 text-navy active:bg-navy/5"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-navy/40"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[80%] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-navy/10 px-4">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-navy/60 active:bg-navy/5"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <nav className="flex-1 space-y-1 px-4 py-4">
              {navItems.map(({ label, icon: Icon, active }) => (
                <a
                  key={label}
                  href="#"
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-electric/10 text-electric"
                      : "text-navy/60 hover:bg-navy/5 hover:text-navy"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
