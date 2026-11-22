import { countInterestMatches, discoverDestinations } from "@/lib/discover-destinations";
import {
  extractTravelInfo,
  generateAssistantReply,
  getNextMissingField,
  type TravelInfoExtraction,
} from "@/lib/extract-travel-info";
import type { Destination, TravelerContext, TripDetailField } from "@/types/travel";

export type ConversationTurnInput = {
  message: string;
  /** The traveler context before this message. */
  travelerContext: TravelerContext;
  /** Destinations already approved or passed on, which shouldn't be suggested again. */
  excludeIds: string[];
  /**
   * Whether Kai has replied before in this conversation. Kai's replies end by
   * asking for the next missing trip detail, so after one, the traveler's
   * message may be a short answer to that question ("usa", "5 days").
   */
  isFollowUp?: boolean;
};

export type ConversationTurnResult = {
  extraction: TravelInfoExtraction;
  /** The question this message was read as answering, if any. */
  pendingField?: TripDetailField;
  /** The full context after this message. Existing details and interests are kept. */
  travelerContext: TravelerContext;
  /** New suggestions when the message taught Kai something, otherwise null (keep current ones). */
  suggestions: Destination[] | null;
  reply: string;
};

/**
 * One chat turn, from the traveler's message to Kai's reply: work out which
 * question (if any) the message answers, extract trip details and interests,
 * merge them into the existing context, re-rank destinations if anything new
 * was learned, and describe the result.
 *
 * Pure — the chat panel applies the result to the stores — so the whole
 * message-to-recommendation flow can be tested without a browser.
 */
export function runConversationTurn({
  message,
  travelerContext,
  excludeIds,
  isFollowUp = false,
}: ConversationTurnInput): ConversationTurnResult {
  // Evaluated on the context before this message, this is exactly what Kai's
  // previous reply asked for.
  const pendingField = isFollowUp ? getNextMissingField(travelerContext) : undefined;
  const extraction = extractTravelInfo(message, { pendingField });

  const skipped = new Set(travelerContext.skippedQuestions ?? []);
  if (extraction.skippedField) skipped.add(extraction.skippedField);

  const updatedContext: TravelerContext = {
    ...travelerContext,
    ...extraction.contextUpdate,
    interests: Array.from(new Set([...travelerContext.interests, ...extraction.newInterests])),
    skippedQuestions: [...skipped],
  };

  let suggestions: Destination[] | null = null;
  let reply: string;

  if (extraction.hasNewInfo) {
    suggestions = discoverDestinations(updatedContext, excludeIds);
    reply = generateAssistantReply(extraction, updatedContext, {
      suggestionCount: suggestions.length,
      matchingCount:
        updatedContext.interests.length > 0
          ? countInterestMatches(suggestions, updatedContext.interests)
          : undefined,
      pendingField,
    });
  } else {
    reply = generateAssistantReply(extraction, updatedContext, { pendingField });
  }

  return { extraction, pendingField, travelerContext: updatedContext, suggestions, reply };
}
