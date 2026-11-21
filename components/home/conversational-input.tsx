"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Coffee, Landmark, Mountain, Waves } from "lucide-react";
import { HOME_QUICK_PROMPTS, type ChatActionChip } from "@/lib/chat";
import { extractTravelInfo, generateAssistantReply } from "@/lib/extract-travel-info";
import { useTravelStore } from "@/stores/travel-store";
import type { ConversationMessage } from "@/types/travel";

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

function createMessage(
  role: ConversationMessage["role"],
  content: string,
): ConversationMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    timestamp: Date.now(),
  };
}

export function ConversationalInput() {
  const [value, setValue] = useState("");

  const conversationMessages = useTravelStore((state) => state.conversationMessages);
  const travelerContext = useTravelStore((state) => state.travelerContext);
  const addConversationMessage = useTravelStore((state) => state.addConversationMessage);
  const updateTravelerContext = useTravelStore((state) => state.updateTravelerContext);
  const addInterest = useTravelStore((state) => state.addInterest);

  function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    addConversationMessage(createMessage("user", trimmed));

    const extraction = extractTravelInfo(trimmed);

    if (Object.keys(extraction.contextUpdate).length > 0) {
      updateTravelerContext(extraction.contextUpdate);
    }
    extraction.newInterests.forEach((interest) => addInterest(interest));

    // Build the post-update context locally — the store update above is
    // synchronous, but `travelerContext` here is still the pre-update snapshot.
    const updatedContext = {
      ...travelerContext,
      ...extraction.contextUpdate,
      interests: Array.from(
        new Set([...travelerContext.interests, ...extraction.newInterests]),
      ),
    };

    const reply = generateAssistantReply(extraction, updatedContext);
    addConversationMessage(createMessage("assistant", reply));

    setValue("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitPrompt(value);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(value);
    }
  }

  function handleChipClick(chip: ChatActionChip) {
    submitPrompt(chip.prompt);
  }

  const rows = Math.min(6, Math.max(1, value.split("\n").length));
  const hasText = value.trim().length > 0;

  return (
    <section aria-label="Ask Kai to plan your trip" className="flex flex-col gap-3">
      {conversationMessages.length > 0 && (
        <div className="flex max-h-80 flex-col gap-3 overflow-y-auto rounded-[20px] border border-line bg-navy-800 p-4">
          {conversationMessages.map((entry) => (
            <div
              key={entry.id}
              className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <p
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                  entry.role === "user"
                    ? "bg-blue text-white"
                    : "bg-navy-950 border border-line text-pale"
                }`}
              >
                {entry.content}
              </p>
            </div>
          ))}
        </div>
      )}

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
