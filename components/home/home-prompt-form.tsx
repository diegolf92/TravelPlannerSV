"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useKaiStore } from "@/lib/store";

type HomePromptFormProps = {
  onFocusChange?: (focused: boolean) => void;
};

export function HomePromptForm({ onFocusChange }: HomePromptFormProps) {
  const router = useRouter();
  const [value, setValue] = useState("");

  function startPlanning(prompt: string) {
    const text = prompt.trim();
    if (text) {
      useKaiStore.getState().setPendingPrompt(text);
    }
    router.push("/plan");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startPlanning(value);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-xl rounded-full bg-navy/70 backdrop-blur-md border border-line p-1.5 pl-5 flex items-center gap-2 focus-within:border-pale/50 transition-colors"
    >
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        aria-label="Tell Kai about your trip"
        placeholder="e.g. 4 days, surf and coffee, flying from Miami"
        className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-pale placeholder:text-steel/75 focus:outline-none"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 shrink-0 rounded-full bg-lime text-navy font-semibold text-sm h-11 px-4 sm:px-5 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <span>Plan my trip</span>
        <ArrowRight className="size-4" strokeWidth={2.25} />
      </button>
    </form>
  );
}
