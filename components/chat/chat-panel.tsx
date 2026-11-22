"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, Coffee, Landmark, MessageSquareQuote, Mountain, Waves } from "lucide-react";
import { detectPerspectivesIntent } from "@/lib/reviews/intent";
import type { PerspectiveFilter } from "@/lib/reviews/select";
import { openLocalPerspectives } from "@/stores/perspective-actions";
import { HOME_QUICK_PROMPTS } from "@/lib/chat";
import { createId } from "@/lib/create-id";
import { runConversationTurn } from "@/lib/conversation-turn";
import { SAMPLE_ITINERARY_HREF } from "@/lib/nav-items";
import { Logo } from "@/components/layout/logo";
import { useKaiStore } from "@/lib/store";
import { CHAT_INPUT_ID, isDesktopViewport } from "@/components/workspace/use-planning";
import { applyPlannerResponse } from "@/lib/planner/apply";
import { callPlanner } from "@/lib/planner/client";
import {
  basicMatchReasons,
  buildPlannerRequest,
  commitPlannerOutcome,
  getDiscoveryExcludeIds,
  getPlannerSnapshot,
  discoverMoreIfThin,
  shouldDiscoverMore,
} from "@/stores/planning-actions";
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
  action?: ConversationMessage["action"],
): ConversationMessage {
  return {
    id: createId(),
    role,
    content,
    timestamp: Date.now(),
    ...(action ? { action } : {}),
  };
}

/** Added to a basic-mode reply when the traveler sounds undecided (the AI planner words its own). */
const PERSPECTIVES_NOTE =
  "Not sure where to go? Local Perspectives shows places that synthetic Salvadoran personas — AI-generated with NVIDIA Nemotron Personas, not real people — mention in their travel narratives, each matched to a place Kai has verified.";

const FALLBACK_NOTICES = {
  not_configured: "(The AI planner isn't configured, so I used basic keyword matching.)",
  unavailable: "(I couldn't reach the AI planner just now, so I used basic keyword matching.)",
} as const;

/**
 * The CHAT module, and what drives the workspace. Each message goes to the AI
 * planner (/api/planner), which interprets it against the conversation and
 * current plan and decides how trip details, preferences, the destination
 * search and the itinerary change; the outcome is applied to the stores.
 * If the planner isn't configured or fails, the message is handled by basic
 * keyword matching instead — and the reply says so.
 */
export function ChatPanel() {
  const [value, setValue] = useState("");
  const logRef = useRef<HTMLDivElement | null>(null);
  const previousCount = useRef<number | null>(null);

  const conversationMessages = useTravelStore((state) => state.conversationMessages);
  const addConversationMessage = useTravelStore((state) => state.addConversationMessage);
  const isPlanning = useTravelStore((state) => state.isPlanning);
  const setPlanning = useTravelStore((state) => state.setPlanning);

  // Keep the newest message in view. Scrolls only the conversation itself
  // (scrollIntoView would also scroll the fixed map canvas behind the panel).
  useEffect(() => {
    const count = conversationMessages.length;
    const log = logRef.current;
    if (log && (previousCount.current === null || count > previousCount.current)) {
      log.scrollTo({ top: log.scrollHeight, behavior: previousCount.current === null ? "auto" : "smooth" });
    }
    previousCount.current = count;
  }, [conversationMessages.length]);

  /** Basic keyword matching, used only when the AI planner can't answer. */
  function runBasicTurn(message: string, notice: string): { reply: string; changedSuggestions: boolean } {
    const session = useTravelStore.getState();
    const turn = runConversationTurn({
      message,
      travelerContext: session.travelerContext,
      excludeIds: getDiscoveryExcludeIds(),
      // The user's message is already in the conversation, so look before it.
      isFollowUp: session.conversationMessages.slice(0, -1).some((m) => m.role === "assistant"),
    });
    session.updateTravelerContext(turn.travelerContext);
    if (turn.suggestions) {
      session.setActiveSearch(null);
      session.showSuggestions({
        suggestions: turn.suggestions,
        reasons: basicMatchReasons(turn.suggestions, turn.travelerContext.interests),
        source: turn.travelerContext.interests.length > 0 ? "basic" : "starter",
      });
    }
    return { reply: `${notice} ${turn.reply}`, changedSuggestions: Boolean(turn.suggestions?.length) };
  }

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || useTravelStore.getState().isPlanning) return;

    setValue("");
    addConversationMessage(createMessage("user", trimmed));
    setPlanning(true);

    let reply: string;
    let changedSuggestions = false;
    // Local Perspectives: the AI planner decides when to point there; without
    // it, a phrase check stands in. `openPerspectives` = open it right away.
    let perspectives: PerspectiveFilter | null = null;
    let openPerspectives = false;
    let plannerAnswered = false;
    try {
      const result = await callPlanner(buildPlannerRequest(trimmed));
      if (result.ok) {
        // Applied to the state as it is now (the traveler may have approved places meanwhile).
        const outcome = applyPlannerResponse(getPlannerSnapshot(), result.response, {
          droppedIds: result.droppedIds,
        });
        commitPlannerOutcome(outcome);
        plannerAnswered = true;
        reply = outcome.reply;
        changedSuggestions = Boolean(outcome.results?.suggestions.length);
        openPerspectives = Boolean(outcome.perspectives);
        // If the model didn't hand off but the message clearly asks for it, offer the button only.
        perspectives = outcome.perspectives ?? detectPerspectivesIntent(trimmed);
      } else {
        ({ reply, changedSuggestions } = runBasicTurn(trimmed, FALLBACK_NOTICES[result.reason]));
      }
    } catch {
      ({ reply, changedSuggestions } = runBasicTurn(trimmed, FALLBACK_NOTICES.unavailable));
    } finally {
      setPlanning(false);
    }

    if (!plannerAnswered) {
      // Basic keyword mode: check the phrasing directly.
      const detected = detectPerspectivesIntent(trimmed);
      if (detected) {
        perspectives = detected;
        openPerspectives = true;
        reply = `${reply} ${PERSPECTIVES_NOTE}`;
      }
    }

    addConversationMessage(
      createMessage("assistant", reply, perspectives ? { type: "open-perspectives", filter: perspectives } : undefined),
    );

    // On desktop there's room to show the new results next to the chat.
    // On small screens the traveler stays in the chat; the nav badge or the
    // message's button takes them there.
    if (perspectives && openPerspectives && isDesktopViewport()) {
      void openLocalPerspectives(perspectives);
    } else if (changedSuggestions && isDesktopViewport()) {
      useKaiStore.getState().openPanel("suggestions");
    }

    // Few places for this search? Look beyond KAI's own places (live, verified discovery).
    if (shouldDiscoverMore()) {
      setPlanning(true);
      let note: string | null = null;
      try {
        note = await discoverMoreIfThin();
      } finally {
        setPlanning(false);
      }
      if (note) addConversationMessage(createMessage("assistant", note));
    }
  }

  // A message typed on the home page is sent once, when the planner opens.
  // Deferred a tick so the persisted session (restored by SessionHydrationGate
  // on first load) is in place before the message is added to it.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const prompt = useKaiStore.getState().pendingPrompt;
      if (!prompt) return;
      useKaiStore.getState().setPendingPrompt(null);
      void submitPrompt(prompt);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitPrompt(value);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(value);
    }
  }

  const rows = Math.min(5, Math.max(1, value.split("\n").length));
  const hasText = value.trim().length > 0;
  const isEmpty = conversationMessages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation with Kai"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 flex flex-col gap-4"
      >
        {isEmpty ? (
          <div className="flex flex-col gap-3 py-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
              AI travel planning for El Salvador
            </p>
            <h1 className="font-display text-[24px] leading-[30px] font-semibold tracking-tight text-pale">
              Plan your trip with people who actually live here.
            </h1>
            <p className="text-sm leading-6 text-steel">
              Tell Kai how many days you have, where you&apos;re flying from, your budget, and what
              you love. Kai notes it, suggests places to approve, and helps you shape the days.
            </p>
            <Link
              href={SAMPLE_ITINERARY_HREF}
              className="inline-flex items-center gap-1.5 w-fit text-xs font-semibold text-blue-soft hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Or see a sample itinerary
              <ArrowRight className="size-3.5" strokeWidth={2.25} />
            </Link>
          </div>
        ) : (
          conversationMessages.map((entry) =>
            entry.role === "user" ? (
              <div key={entry.id} className="flex justify-end">
                <p className="max-w-[88%] whitespace-pre-wrap rounded-[16px] rounded-tr-[4px] bg-blue px-4 py-2.5 text-sm leading-6 text-white">
                  {entry.content}
                </p>
              </div>
            ) : (
              <div key={entry.id} className="flex items-start gap-2.5">
                <div className="size-7 rounded-full bg-blue shrink-0 grid place-items-center mt-0.5 border border-line">
                  <Logo variant="compact" className="size-4" />
                </div>
                <div className="flex max-w-[88%] flex-col items-start gap-2">
                  <p className="whitespace-pre-wrap rounded-[16px] rounded-tl-[4px] bg-navy-800 border border-line px-4 py-2.5 text-sm leading-6 text-pale">
                    {entry.content}
                  </p>
                  {entry.action?.type === "open-perspectives" && (
                    <button
                      type="button"
                      onClick={() => void openLocalPerspectives(entry.action!.filter)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-lime/50 h-9 px-3.5 text-[13px] font-semibold text-lime hover:bg-lime hover:text-navy active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                    >
                      <MessageSquareQuote className="size-4" strokeWidth={2.25} />
                      {entry.action.filter.mode === "beyond-capital"
                        ? "Local Perspectives beyond the capital"
                        : entry.action.filter.mode === "region"
                          ? `Local Perspectives in ${entry.action.filter.department}`
                          : "Open Local Perspectives"}
                    </button>
                  )}
                </div>
              </div>
            ),
          )
        )}
        {isPlanning && (
          <div className="flex items-center gap-2.5" aria-label="Kai is thinking">
            <div className="size-7 rounded-full bg-blue shrink-0 grid place-items-center border border-line">
              <Logo variant="compact" className="size-4" />
            </div>
            <div className="rounded-[16px] rounded-tl-[4px] bg-navy-800 border border-line px-4 py-3 inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-lime animate-pulse" />
                <span className="size-1.5 rounded-full bg-lime animate-pulse [animation-delay:150ms]" />
                <span className="size-1.5 rounded-full bg-lime animate-pulse [animation-delay:300ms]" />
              </span>
              <span className="text-xs font-medium text-muted">Kai is planning…</span>
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line px-3 pt-3 pb-3 flex flex-col gap-2.5">
        {isEmpty && (
          <div role="group" aria-label="Quick trip ideas" className="flex gap-2 overflow-x-auto kai-no-scrollbar">
            {HOME_QUICK_PROMPTS.map((chip, idx) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => void submitPrompt(chip.prompt)}
                className="inline-flex items-center gap-1.5 rounded-full h-9 px-3.5 bg-navy-800 border border-line text-steel text-[13px] font-medium whitespace-nowrap hover:border-lime/40 hover:text-pale active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                <PromptIcon index={idx} />
                <span>{chip.label}</span>
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-[20px] bg-navy-800 border border-line p-2 pl-4 flex items-end gap-2 shadow-lg transition-colors duration-150 focus-within:border-lime/60 focus-within:ring-4 focus-within:ring-lime/10"
        >
          <textarea
            id={CHAT_INPUT_ID}
            rows={rows}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isEmpty ? "e.g. 5 days from Miami, ~$800, surf and volcanoes" : "Tell Kai more…"}
            aria-label="Message Kai"
            className="flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-pale placeholder:text-muted focus:outline-none"
          />
          <button
            type="submit"
            disabled={!hasText || isPlanning}
            aria-label="Send message"
            className="size-10 rounded-full bg-lime text-navy grid place-items-center shrink-0 transition-all duration-150 hover:bg-lime-hover active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <ArrowUp className="size-5 text-navy" strokeWidth={2.25} />
          </button>
        </form>
      </div>
    </div>
  );
}
