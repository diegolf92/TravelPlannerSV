import type { PerspectiveFilter } from "@/lib/reviews/select";

// Core domain models for KAI's travel planning session.
// UI-only mock data (e.g. lib/destinations.ts) is intentionally separate from this model.

export type TravelStyle =
  | "relaxed"
  | "adventure"
  | "cultural"
  | "luxury"
  | "budget-friendly"
  | "family"
  | "romantic"
  | "solo";

export type TransportationMode =
  | "rental-car"
  | "public-transport"
  | "private-driver"
  | "rideshare"
  | "walking"
  | "tour-group";

export type TravelDates = {
  startDate: string;
  endDate: string;
};

export type Money = {
  amount: number;
  currency: string;
};

/** Trip details Kai asks about in the chat, in the order it asks for them. */
export type TripDetailField =
  | "startingLocation"
  | "durationDays"
  | "interests"
  | "budget"
  | "travelDates";

export type TravelerContext = {
  startingLocation: string;
  travelDates?: TravelDates;
  durationDays: number;
  travelersCount: number;
  budget?: Money;
  interests: string[];
  travelStyle?: TravelStyle;
  transportationPreferences?: TransportationMode[];
  constraints: string[];
  preferredLanguage: string;
  additionalNotes?: string;
  /** Questions the traveler chose not to answer ("not sure", "skip"), so Kai stops asking them. */
  skippedQuestions?: TripDetailField[];
  /** Kinds of places the traveler never wants suggested (same vocabulary as interests). */
  avoidInterests?: string[];
};

export type DestinationCategory =
  | "beach"
  | "volcano"
  | "nature"
  | "culture"
  | "history"
  | "adventure"
  | "food"
  | "coffee"
  | "lake"
  | "nightlife"
  | "shopping"
  | "wellness"
  | "family"
  | "surf"
  | "waterfall"
  | "viewpoint";

// A planning-estimate price band, not a quoted or guaranteed price.
export type CostEstimate = {
  minAmount: number;
  maxAmount: number;
  currency: string;
};

/** Broad region of El Salvador, used for "near the coast"-style requests. */
export type DestinationArea = "coast" | "san-salvador" | "west" | "north" | "east";

/** Where a place's information comes from. */
export type PlaceProvenance =
  /** Hand-written in lib/destination-catalog.ts, with local tips. */
  | "curated"
  /** Found in OpenStreetMap / Wikidata and verified automatically. */
  | "discovered";

/** The authoritative record a discovered place was verified against. */
export type PlaceSource = {
  provider: "openstreetmap" | "wikidata";
  /** e.g. "node/123" (OSM) or "Q12345" (Wikidata). */
  id: string;
  url: string;
  /** ISO date the record was retrieved. */
  checkedAt: string;
};

/** General character of a place (a planning hint, not a verified measurement). */
export type DestinationVibe = "quiet" | "moderate" | "lively";

export type Destination = {
  id: string;
  name: string;
  location: string;
  description: string;
  categories: DestinationCategory[];
  area?: DestinationArea;
  vibe?: DestinationVibe;
  /** Absent means "curated". */
  provenance?: PlaceProvenance;
  /** One of El Salvador's 14 departments (approximate for discovered places). */
  department?: string;
  /** What kind of place it is (waterfall, beach, town…), for discovered places. */
  kind?: string;
  /** Set for discovered places: the record they were verified against. */
  source?: PlaceSource;
  /** How well-documented a discovered place is in its sources (higher = more notable). */
  notability?: number;
  // Free-text interest keywords used for matching against TravelerContext.interests
  // (kept in the same vocabulary produced by lib/extract-travel-info.ts).
  tags: string[];
  estimatedVisitDuration: string;
  // Numeric form of estimatedVisitDuration (rounded up), used by the discovery
  // engine to compare against trip length. E.g. "Half-day" -> 0.5, "1-2 days" -> 2.
  estimatedVisitDays: number;
  estimatedCost?: CostEstimate;
  practicalConsiderations?: string[];
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
};

export type ItineraryStopStatus = "planned" | "confirmed" | "skipped" | "completed";

export type ItineraryStop = {
  id: string;
  destinationId: string;
  day: number;
  order: number;
  suggestedArrivalTime?: string;
  notes?: string;
  status: ItineraryStopStatus;
};

export type ConversationRole = "user" | "assistant" | "system";

/** A button attached to one of Kai's messages. */
export type ConversationAction = {
  type: "open-perspectives";
  filter: PerspectiveFilter;
};

export type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
  timestamp: number;
  action?: ConversationAction;
};
