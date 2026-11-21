"use client";

import { create } from "zustand";
import { INITIAL_CHAT_MESSAGES, type ChatMessage } from "@/lib/chat";
import { DESTINATIONS } from "@/lib/destinations";

export type ActiveCategoryFilter =
  | "All"
  | "Beaches"
  | "Volcanoes"
  | "Colonial towns"
  | "Coffee";

type KaiStore = {
  savedIds: string[];
  selectedCategory: ActiveCategoryFilter;
  messages: ChatMessage[];
  isThinking: boolean;
  toastMessage: string | null;
  toggleSaved: (id: string) => void;
  setSelectedCategory: (category: ActiveCategoryFilter) => void;
  sendPrompt: (promptText: string) => void;
  clearChat: () => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let replyTimer: ReturnType<typeof setTimeout> | undefined;

export const useKaiStore = create<KaiStore>((set, get) => ({
  savedIds: ["santa-ana-volcano", "el-tunco"],
  selectedCategory: "All",
  messages: INITIAL_CHAT_MESSAGES,
  isThinking: false,
  toastMessage: null,

  toggleSaved: (id) => {
    const exists = get().savedIds.includes(id);
    const next = exists
      ? get().savedIds.filter((item) => item !== id)
      : [...get().savedIds, id];
    const dest = DESTINATIONS.find((d) => d.id === id);
    set({ savedIds: next });
    get().showToast(
      exists
        ? `Removed ${dest?.name ?? "stop"} from Saved`
        : `Saved ${dest?.name ?? "stop"} to your list`
    );
  },

  setSelectedCategory: (category) => set({ selectedCategory: category }),

  sendPrompt: (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-msg-${get().messages.length + 1}`,
      role: "user",
      content: trimmed,
    };

    set({
      messages: [...get().messages, userMsg],
      isThinking: true,
    });

    if (replyTimer) clearTimeout(replyTimer);

    const lower = trimmed.toLowerCase();
    const isCoffeeOrTowns =
      lower.includes("coffee") ||
      lower.includes("town") ||
      lower.includes("ataco") ||
      lower.includes("juayua") ||
      lower.includes("suchitoto");

    const isBeach =
      lower.includes("beach") ||
      lower.includes("surf") ||
      lower.includes("tunco") ||
      lower.includes("zonte");

    replyTimer = setTimeout(() => {
      const currentCount = get().messages.length;
      const reply: ChatMessage = isCoffeeOrTowns
        ? {
            id: `kai-msg-${currentCount + 1}`,
            role: "assistant",
            content:
              "Don Ramiro, Sofía, and Marta point straight to cool morning walks, family coffee fincas, and unhurried plazas in the hills and colonial towns.",
            destinationIds: ["ataco", "juayua", "suchitoto"],
            itineraryProposal: {
              tripId: "highlands-and-coffee-2d",
              title: "Highlands, crater & coffee route",
              subtitle: "Cool mountain mornings, coffee tastings, and local plazas",
              highlights: [
                "Morning coffee farm walk in Concepción de Ataco",
                "Local plaza bites in Juayúa before midday",
                "Quiet cobblestone stroll in Suchitoto",
              ],
            },
            actions: [
              {
                id: "reply-act-1",
                label: "Make it cheaper",
                prompt: "Show lower-cost local food and bus options for this route.",
              },
              {
                id: "reply-act-2",
                label: "Save itinerary",
                prompt: "Save this highlands and coffee route to My Trips.",
              },
            ],
          }
        : isBeach
          ? {
              id: `kai-msg-${currentCount + 1}`,
              role: "assistant",
              content:
                "Andrea and Diego recommend starting early by the water while swells are clean and breezes are light, then taking a slower break later in the day.",
              destinationIds: ["el-tunco", "el-zonte", "coatepeque-lake"],
              itineraryProposal: {
                tripId: "surf-and-volcanoes-3d",
                title: "3 days of surf & volcanoes",
                subtitle: "Coastal mornings at El Tunco & El Zonte with highland balance",
                highlights: [
                  "Early tide surf session at El Tunco",
                  "Calmer coastal pace at El Zonte",
                  "Volcano & crater lake option when you want elevation",
                ],
              },
              actions: [
                {
                  id: "reply-act-3",
                  label: "Add a beach day",
                  prompt: "Give me an extra slow beach morning at El Zonte.",
                },
                {
                  id: "reply-act-4",
                  label: "Save itinerary",
                  prompt: "Save this itinerary to My Trips.",
                },
              ],
            }
          : {
              id: `kai-msg-${currentCount + 1}`,
              role: "assistant",
              content:
                "Carlos, Mateo, and Andrea shaped this mix around timing and local rhythm—early trails, calm water windows, and neighborhood spots that locals actually visit.",
              destinationIds: ["santa-ana-volcano", "coatepeque-lake", "el-tunco"],
              itineraryProposal: {
                tripId: "surf-and-volcanoes-3d",
                title: "3 days of surf & volcanoes",
                subtitle: "Balanced coast, crater views, and local guides",
                highlights: [
                  "Start Santa Ana Volcano early for clear crater views",
                  "Boat & lakeside stop at Lake Coatepeque",
                  "Sunset and morning sessions by the coast",
                ],
              },
              actions: [
                {
                  id: "reply-act-5",
                  label: "Make it cheaper",
                  prompt: "Suggest budget-friendly local meals and public transport tips.",
                },
                {
                  id: "reply-act-6",
                  label: "Save itinerary",
                  prompt: "Save this itinerary to My Trips.",
                },
              ],
            };

      set((state) => ({
        messages: [...state.messages, reply],
        isThinking: false,
      }));
    }, 650);
  },

  clearChat: () => set({ messages: INITIAL_CHAT_MESSAGES, isThinking: false }),

  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 2600);
  },

  clearToast: () => set({ toastMessage: null }),
}));
