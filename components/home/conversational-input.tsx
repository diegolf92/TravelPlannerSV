"use client";

import { ArrowUp } from "lucide-react";
import { useState } from "react";
import { quickPrompts } from "@/lib/destinations";
import { extractTravelInfo, generateAssistantReply } from "@/lib/extract-travel-info";
import { useTravelStore } from "@/stores/travel-store";
import type { ConversationMessage } from "@/types/travel";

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
  const [message, setMessage] = useState("");

  const conversationMessages = useTravelStore((state) => state.conversationMessages);
  const travelerContext = useTravelStore((state) => state.travelerContext);
  const addConversationMessage = useTravelStore((state) => state.addConversationMessage);
  const updateTravelerContext = useTravelStore((state) => state.updateTravelerContext);
  const addInterest = useTravelStore((state) => state.addInterest);

  function handleSend() {
    const trimmed = message.trim();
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

    setMessage("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleSend();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <section className="space-y-3">
      {conversationMessages.length > 0 && (
        <div className="flex max-h-80 flex-col gap-3 overflow-y-auto rounded-2xl border border-navy/10 bg-white p-4">
          {conversationMessages.map((entry) => (
            <div
              key={entry.id}
              className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <p
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                  entry.role === "user"
                    ? "bg-electric text-white"
                    : "bg-pale text-navy"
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
        className="flex items-end gap-3 rounded-2xl border border-navy/10 bg-white p-3 shadow-sm focus-within:border-electric/40"
      >
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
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
