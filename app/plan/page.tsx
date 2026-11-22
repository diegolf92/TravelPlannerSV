import type { Metadata } from "next";
import { PlanningWorkspace } from "@/components/workspace/planning-workspace";

export const metadata: Metadata = {
  title: "Plan your trip — Kai",
};

export default function PlanPage() {
  return <PlanningWorkspace />;
}
