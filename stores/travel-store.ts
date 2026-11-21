import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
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
};

type TravelActions = {
  updateTravelerContext: (update: Partial<TravelerContext>) => void;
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
};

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
        set({ suggestedDestinations: destinations }),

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
      }),
    },
  ),
);
