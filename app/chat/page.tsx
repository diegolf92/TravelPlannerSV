"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUp, RotateCcw, Route } from "lucide-react";
import { DESTINATIONS } from "@/lib/destinations";
import { HOME_QUICK_PROMPTS } from "@/lib/chat";
import { useKaiStore } from "@/lib/store";
import { Logo } from "@/components/layout/logo";
import { DestinationCard } from "@/components/ui/destination-card";

export default function ChatPage() {
  const messages = useKaiStore((s) => s.messages);
  const isThinking = useKaiStore((s) => s.isThinking);
  const sendPrompt = useKaiStore((s) => s.sendPrompt);
  const clearChat = useKaiStore((s) => s.clearChat);
  const showToast = useKaiStore((s) => s.showToast);

  const [input, setInput] = useState("");
  const [showFreshStart, setShowFreshStart] = useState(false);

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setShowFreshStart(false);
    sendPrompt(trimmed);
    setInput("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  const rows = Math.min(6, Math.max(1, input.split("\n").length));
  const hasText = input.trim().length > 0;

  return (
    <div className="mx-auto max-w-3xl min-h-[calc(100vh-8.5rem)] lg:min-h-screen px-4 sm:px-6 pt-4 pb-28 lg:pb-8 flex flex-col justify-between gap-6">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-col gap-0.5">
            <h1 className="font-display text-[26px] leading-[32px] font-semibold text-pale">
              Chat with Kai
            </h1>
            <p className="text-xs text-muted">
              AI guided by real locals · El Salvador
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFreshStart((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-full border border-line text-pale text-xs font-semibold px-3.5 h-9 hover:bg-navy-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              {showFreshStart ? "Show thread" : "New prompt"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowFreshStart(false);
                clearChat();
                showToast("Reset conversation to sample local guide thread");
              }}
              aria-label="Reset chat"
              className="size-9 rounded-full border border-line text-steel hover:bg-navy-700 hover:text-pale grid place-items-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <RotateCcw className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {showFreshStart ? (
          <div className="rounded-[24px] bg-navy-800 border border-line p-6 sm:p-8 flex flex-col items-center text-center gap-5">
            <Logo variant="stacked" className="h-28" />
            <div className="flex flex-col gap-1.5 max-w-md">
              <h2 className="font-display text-xl font-semibold text-pale">
                What kind of trip are you picturing?
              </h2>
              <p className="text-sm text-steel">
                Tell Kai how many days you have and what you enjoy. Responses draw
                on local surfers, guides, coffee growers, and hosts.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg text-left">
              {HOME_QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleSend(chip.prompt)}
                  className="rounded-[16px] bg-navy-700/80 border border-line p-3.5 text-xs font-medium text-pale hover:border-lime/50 hover:bg-navy-700 active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5" role="log" aria-live="polite">
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[80%] rounded-[16px] rounded-tr-[4px] bg-blue text-white px-4 py-3 text-[15px] leading-6">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const cards = (msg.destinationIds ?? [])
                .map((id) => DESTINATIONS.find((d) => d.id === id))
                .filter((d): d is NonNullable<typeof d> => Boolean(d));

              return (
                <div key={msg.id} className="flex flex-col gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="size-7 rounded-full bg-blue shrink-0 grid place-items-center mt-0.5 border border-line">
                      <Logo variant="compact" className="size-4" />
                    </div>
                    <div className="max-w-[88%] sm:max-w-[85%] rounded-[16px] rounded-tl-[4px] bg-navy-800 border border-line px-4 py-3 text-[15px] leading-6 text-pale">
                      {msg.content}
                    </div>
                  </div>

                  {cards.length > 0 && (
                    <div className="pl-9 flex gap-3.5 overflow-x-auto pb-1">
                      {cards.map((dest) => (
                        <div
                          key={dest.id}
                          className="w-[260px] sm:w-[275px] shrink-0 flex"
                        >
                          <DestinationCard
                            destination={dest}
                            variant="compact"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.itineraryProposal && (
                    <div className="ml-9 rounded-[20px] bg-navy-800 border border-line p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
                            Suggested itinerary
                          </span>
                          <h2 className="font-display text-lg font-semibold text-pale">
                            {msg.itineraryProposal.title}
                          </h2>
                          <p className="text-xs text-steel">
                            {msg.itineraryProposal.subtitle}
                          </p>
                        </div>

                        <Link
                          href={`/trips/${msg.itineraryProposal.tripId}`}
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-lime text-navy font-semibold text-xs px-4 h-10 shrink-0 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                        >
                          <Route className="size-3.5 text-navy" strokeWidth={2.25} />
                          <span>Open itinerary</span>
                        </Link>
                      </div>

                      <ul className="flex flex-col gap-1.5 border-t border-line pt-3 text-xs text-steel">
                        {msg.itineraryProposal.highlights.map((point) => (
                          <li key={point} className="flex items-start gap-2">
                            <span className="mt-1.5 size-1.5 rounded-full bg-lime shrink-0" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="pl-9 flex flex-wrap gap-2">
                      {msg.actions.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            if (act.label === "Save itinerary") {
                              showToast(
                                "Saved 3 days of surf & volcanoes to My Trips"
                              );
                            } else {
                              handleSend(act.prompt);
                            }
                          }}
                          className="inline-flex items-center rounded-full h-9 px-3.5 border border-line text-pale text-xs font-medium hover:bg-navy-700 active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-center gap-2.5 pl-1">
                <div className="size-7 rounded-full bg-blue shrink-0 grid place-items-center border border-line">
                  <Logo variant="compact" className="size-4" />
                </div>
                <div className="rounded-[16px] rounded-tl-[4px] bg-navy-800 border border-line px-4 py-3 inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-lime animate-pulse" />
                    <span className="size-1.5 rounded-full bg-lime animate-pulse [animation-delay:150ms]" />
                    <span className="size-1.5 rounded-full bg-lime animate-pulse [animation-delay:300ms]" />
                  </span>
                  <span className="text-xs font-medium text-muted">
                    Asking the locals…
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="sticky bottom-20 lg:bottom-4 z-20 rounded-[20px] bg-navy-800 border border-line p-2 pl-4 flex items-end gap-2 shadow-lg transition-colors duration-150 focus-within:border-lime/60 focus-within:ring-4 focus-within:ring-lime/10"
      >
        <textarea
          rows={rows}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Where do you want to explore in El Salvador?"
          aria-label="Message Kai"
          className="flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-pale placeholder:text-muted focus:outline-none"
        />

        <button
          type="submit"
          disabled={!hasText}
          aria-label="Send message"
          className={`size-10 rounded-full bg-lime text-navy grid place-items-center shrink-0 transition-all duration-150 hover:bg-lime-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
            !hasText ? "opacity-40 pointer-events-none" : ""
          }`}
        >
          <ArrowUp className="size-5 text-navy" strokeWidth={2.25} />
        </button>
      </form>
    </div>
  );
}
