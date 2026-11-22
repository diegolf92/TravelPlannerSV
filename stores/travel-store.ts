import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DiscoverySearch, SuggestionSource } from "@/lib/planner/types";
import type { PerspectiveFilter } from "@/lib/reviews/select";
import type {
  ConversationMessage,
  Destination,
  ItineraryStop,
  TravelerContext,
} from "@/types/travel";

const STORAGE_KEY = "kai-travel-session";

const initialTravelerContext: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

type TravelState = {
  travelerContext: TravelerContext;
  suggestedDestinations: Destination[];
  approvedDestinations: Destination[];
  rejectedDestinationIds: string[];
  itineraryStops: ItineraryStop[];
  conversationMessages: ConversationMessage[];
  isPlanning: boolean;
  /** The current destination search (set by the AI planner); null when none. */
  activeSearch: DiscoverySearch | null;
  /** Why each current suggestion was chosen, by destination id. */
  suggestionReasons: Record<string, string>;
  /** Where the current suggestions came from, so the UI can label them honestly. */
  suggestionSource: SuggestionSource | null;
  /** Verified places found by live discovery this session (searchable like any other place). */
  discoveredPlaces: Destination[];
  /** Local Perspectives: the perspective on screen, or null. */
  currentPerspectiveId: string | null;
  /** Local Perspectives already shown, oldest first (capped). */
  perspectiveHistory: string[];
  /** Local Perspectives the traveler dismissed — never shown again. */
  dismissedPerspectiveIds: string[];
  /** The Local Perspectives view (surprise / beyond the capital / one region). */
  perspectiveFilter: PerspectiveFilter;
};

type TravelActions = {
  updateTravelerContext: (update: Partial<TravelerContext>) => void;
  setPlanning: (isPlanning: boolean) => void;
  addDiscoveredPlaces: (places: Destination[]) => void;
  setActiveSearch: (search: DiscoverySearch | null) => void;
  /** Replaces the suggestions together with their reasons and source. */
  showSuggestions: (results: {
    suggestions: Destination[];
    reasons: Record<string, string>;
    source: SuggestionSource;
  }) => void;
  addInterest: (interest: string) => void;
  removeInterest: (interest: string) => void;
  addConstraint: (constraint: string) => void;
  removeConstraint: (constraint: string) => void;
  setSuggestedDestinations: (destinations: Destination[]) => void;
  approveDestination: (destination: Destination) => void;
  rejectDestination: (destinationId: string) => void;
  removeApprovedDestination: (destinationId: string) => void;
  addItineraryStop: (stop: ItineraryStop) => void;
  removeItineraryStop: (stopId: string) => void;
  reorderItineraryStops: (stops: ItineraryStop[]) => void;
  addConversationMessage: (message: ConversationMessage) => void;
  /** Shows a perspective and records it in the history. */
  showPerspective: (perspectiveId: string) => void;
  /** Hides a perspective for good. */
  dismissPerspective: (perspectiveId: string) => void;
  setPerspectiveFilter: (filter: PerspectiveFilter) => void;
  clearSession: () => void;
};

const initialState: TravelState = {
  travelerContext: initialTravelerContext,
  suggestedDestinations: [],
  approvedDestinations: [],
  rejectedDestinationIds: [],
  itineraryStops: [],
  conversationMessages: [],
  isPlanning: false,
  activeSearch: null,
  suggestionReasons: {},
  suggestionSource: null,
  discoveredPlaces: [],
  currentPerspectiveId: null,
  perspectiveHistory: [],
  dismissedPerspectiveIds: [],
  perspectiveFilter: { mode: "surprise" },
};

/** How many shown perspectives are remembered (enough to avoid repeats; bounded storage). */
const PERSPECTIVE_HISTORY_LIMIT = 300;

// Fields worth surviving a refresh. `isPlanning` is deliberately excluded —
// it's a transient in-progress flag, and persisting it could resurrect a
// stuck "loading" state with no AI call left running to ever resolve it.
type PersistedTravelState = Pick<
  TravelState,
  | "travelerContext"
  | "suggestedDestinations"
  | "approvedDestinations"
  | "rejectedDestinationIds"
  | "itineraryStops"
  | "conversationMessages"
  | "activeSearch"
  | "suggestionReasons"
  | "suggestionSource"
  | "discoveredPlaces"
  | "currentPerspectiveId"
  | "perspectiveHistory"
  | "dismissedPerspectiveIds"
  | "perspectiveFilter"
>;

export const useTravelStore = create<TravelState & TravelActions>()(
  persist(
    (set) => ({
      ...initialState,

      updateTravelerContext: (update) =>
        set((state) => ({
          travelerContext: { ...state.travelerContext, ...update },
        })),

      addInterest: (interest) =>
        set((state) => {
          if (state.travelerContext.interests.includes(interest)) return state;
          return {
            travelerContext: {
              ...state.travelerContext,
              interests: [...state.travelerContext.interests, interest],
            },
          };
        }),

      removeInterest: (interest) =>
        set((state) => ({
          travelerContext: {
            ...state.travelerContext,
            interests: state.travelerContext.interests.filter((i) => i !== interest),
          },
        })),

      addConstraint: (constraint) =>
        set((state) => {
          if (state.travelerContext.constraints.includes(constraint)) return state;
          return {
            travelerContext: {
              ...state.travelerContext,
              constraints: [...state.travelerContext.constraints, constraint],
            },
          };
        }),

      removeConstraint: (constraint) =>
        set((state) => ({
          travelerContext: {
            ...state.travelerContext,
            constraints: state.travelerContext.constraints.filter(
              (c) => c !== constraint,
            ),
          },
        })),

      setSuggestedDestinations: (destinations) =>
        set({ suggestedDestinations: destinations, suggestionReasons: {}, suggestionSource: null }),

      setPlanning: (isPlanning) => set({ isPlanning }),

      addDiscoveredPlaces: (places) =>
        set((state) => ({
          discoveredPlaces: [
            ...state.discoveredPlaces,
            ...places.filter((p) => !state.discoveredPlaces.some((d) => d.id === p.id)),
          ],
        })),

      setActiveSearch: (search) => set({ activeSearch: search }),

      showSuggestions: ({ suggestions, reasons, source }) =>
        set({ suggestedDestinations: suggestions, suggestionReasons: reasons, suggestionSource: source }),

      approveDestination: (destination) =>
        set((state) => {
          const alreadyApproved = state.approvedDestinations.some(
            (d) => d.id === destination.id,
          );

          return {
            approvedDestinations: alreadyApproved
              ? state.approvedDestinations
              : [...state.approvedDestinations, destination],
            rejectedDestinationIds: state.rejectedDestinationIds.filter(
              (id) => id !== destination.id,
            ),
          };
        }),

      rejectDestination: (destinationId) =>
        set((state) => {
          const alreadyRejected = state.rejectedDestinationIds.includes(destinationId);

          return {
            rejectedDestinationIds: alreadyRejected
              ? state.rejectedDestinationIds
              : [...state.rejectedDestinationIds, destinationId],
            approvedDestinations: state.approvedDestinations.filter(
              (d) => d.id !== destinationId,
            ),
          };
        }),

      removeApprovedDestination: (destinationId) =>
        set((state) => ({
          approvedDestinations: state.approvedDestinations.filter(
            (d) => d.id !== destinationId,
          ),
        })),

      addItineraryStop: (stop) =>
        set((state) => {
          if (state.itineraryStops.some((s) => s.id === stop.id)) return state;
          return { itineraryStops: [...state.itineraryStops, stop] };
        }),

      removeItineraryStop: (stopId) =>
        set((state) => ({
          itineraryStops: state.itineraryStops.filter((s) => s.id !== stopId),
        })),

      reorderItineraryStops: (stops) => set({ itineraryStops: stops }),

      addConversationMessage: (message) =>
        set((state) => ({
          conversationMessages: [...state.conversationMessages, message],
        })),

      showPerspective: (perspectiveId) =>
        set((state) => ({
          currentPerspectiveId: perspectiveId,
          perspectiveHistory: [
            ...state.perspectiveHistory.filter((id) => id !== perspectiveId),
            perspectiveId,
          ].slice(-PERSPECTIVE_HISTORY_LIMIT),
        })),

      dismissPerspective: (perspectiveId) =>
        set((state) => ({
          dismissedPerspectiveIds: state.dismissedPerspectiveIds.includes(perspectiveId)
            ? state.dismissedPerspectiveIds
            : [...state.dismissedPerspectiveIds, perspectiveId],
          currentPerspectiveId: state.currentPerspectiveId === perspectiveId ? null : state.currentPerspectiveId,
        })),

      setPerspectiveFilter: (filter) => set({ perspectiveFilter: filter }),

      clearSession: () => {
        set(initialState);
        // Belt-and-suspenders: set() above already persists the cleared
        // state, but explicitly wiping the key leaves nothing ambiguous.
        useTravelStore.persist.clearStorage();
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      // Next.js renders this store on the server too (where there's no
      // localStorage) before the client ever mounts. Auto-rehydrating here
      // would also run synchronously on the client at import time — before
      // React's hydration pass — producing a mismatch against the
      // server-rendered (unhydrated) markup. Rehydration is instead
      // triggered explicitly, after mount, by SessionHydrationGate.
      skipHydration: true,
      partialize: (state): PersistedTravelState => ({
        travelerContext: state.travelerContext,
        suggestedDestinations: state.suggestedDestinations,
        approvedDestinations: state.approvedDestinations,
        rejectedDestinationIds: state.rejectedDestinationIds,
        itineraryStops: state.itineraryStops,
        conversationMessages: state.conversationMessages,
        activeSearch: state.activeSearch,
        suggestionReasons: state.suggestionReasons,
        suggestionSource: state.suggestionSource,
        discoveredPlaces: state.discoveredPlaces,
        currentPerspectiveId: state.currentPerspectiveId,
        perspectiveHistory: state.perspectiveHistory,
        dismissedPerspectiveIds: state.dismissedPerspectiveIds,
        perspectiveFilter: state.perspectiveFilter,
      }),
    },
  ),
);
