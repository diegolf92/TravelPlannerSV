"use client";

import { ArrowUp } from "lucide-react";
import { useState } from "react";
import { quickPrompts } from "@/lib/destinations";

export function ConversationalInput() {
  const [message, setMessage] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // AI planning is not wired up yet — this is UI shell only.
  }

  return (
    <section className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-3 rounded-2xl border border-navy/10 bg-white p-3 shadow-sm focus-within:border-electric/40"
      >
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Where do you want to explore in El Salvador?"
          rows={1}
          className="flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-navy placeholder:text-navy/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={message.trim().length === 0}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric text-white transition-opacity disabled:opacity-30"
        >
          <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.25} />
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setMessage(label)}
            className="flex items-center gap-1.5 rounded-full border border-navy/10 bg-white px-3 py-1.5 text-xs font-medium text-navy/70 transition-colors hover:border-electric/30 hover:text-electric"
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
