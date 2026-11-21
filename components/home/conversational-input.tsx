"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Coffee, Landmark, Mountain, Waves } from "lucide-react";
import { HOME_QUICK_PROMPTS, type ChatActionChip } from "@/lib/chat";
import { useKaiStore } from "@/lib/store";

function PromptIcon({ index }: { index: number }) {
  const cls = "size-3.5 text-lime shrink-0";
  switch (index) {
    case 0:
      return <Waves className={cls} strokeWidth={2.25} />;
    case 1:
      return <Coffee className={cls} strokeWidth={2.25} />;
    case 2:
      return <Landmark className={cls} strokeWidth={2.25} />;
    default:
      return <Mountain className={cls} strokeWidth={2.25} />;
  }
}

export function ConversationalInput() {
  const router = useRouter();
  const sendPrompt = useKaiStore((s) => s.sendPrompt);
  const [value, setValue] = useState("");

  const submitPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendPrompt(trimmed);
    setValue("");
    router.push("/chat");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitPrompt(value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(value);
    }
  };

  const handleChipClick = (chip: ChatActionChip) => {
    submitPrompt(chip.prompt);
  };

  const rows = Math.min(6, Math.max(1, value.split("\n").length));
  const hasText = value.trim().length > 0;

  return (
    <section aria-label="Ask Kai to plan your trip" className="flex flex-col gap-3">
      <form
        onSubmit={handleSubmit}
        className="rounded-[20px] bg-navy-800 border border-line p-2 pl-4 flex items-end gap-2 transition-colors duration-150 focus-within:border-lime/60 focus-within:ring-4 focus-within:ring-lime/10"
      >
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Where do you want to explore in El Salvador?"
          aria-label="Where do you want to explore in El Salvador?"
          className="flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-pale placeholder:text-muted focus:outline-none"
        />

        <button
          type="submit"
          disabled={!hasText}
          aria-label="Ask Kai"
          className={`size-10 rounded-full bg-lime text-navy grid place-items-center shrink-0 transition-all duration-150 hover:bg-lime-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
            !hasText ? "opacity-40 pointer-events-none" : ""
          }`}
        >
          <ArrowUp className="size-5 text-navy" strokeWidth={2.25} />
        </button>
      </form>

      <div
        role="group"
        aria-label="Quick trip ideas"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {HOME_QUICK_PROMPTS.map((chip, idx) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => handleChipClick(chip)}
            className="inline-flex items-center gap-1.5 rounded-full h-9 px-3.5 bg-navy-800 border border-line text-steel text-[13px] font-medium whitespace-nowrap shrink-0 hover:border-lime/40 hover:text-pale active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <PromptIcon index={idx} />
            <span>{chip.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
