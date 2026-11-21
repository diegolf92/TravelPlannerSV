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
  | "surf";

// A planning-estimate price band, not a quoted or guaranteed price.
export type CostEstimate = {
  minAmount: number;
  maxAmount: number;
  currency: string;
};

export type Destination = {
  id: string;
  name: string;
  location: string;
  description: string;
  categories: DestinationCategory[];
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

export type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
  timestamp: number;
};
