import { CalendarDays, Map, MessageCircle, MessageSquareQuote, Sparkles } from "lucide-react";
import type { ModuleNavItem } from "@/lib/nav-items";

export function ModuleIcon({ name, className }: { name: ModuleNavItem["icon"]; className: string }) {
  switch (name) {
    case "MessageCircle":
      return <MessageCircle className={className} strokeWidth={2} />;
    case "Sparkles":
      return <Sparkles className={className} strokeWidth={2} />;
    case "Quote":
      return <MessageSquareQuote className={className} strokeWidth={2} />;
    case "CalendarDays":
      return <CalendarDays className={className} strokeWidth={2} />;
    case "Map":
      return <Map className={className} strokeWidth={2} />;
  }
}
