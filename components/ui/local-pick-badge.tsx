import { BadgeCheck } from "lucide-react";

type LocalPickBadgeProps = {
  className?: string;
};

export function LocalPickBadge({ className }: LocalPickBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-lime text-navy text-[11px] font-semibold uppercase tracking-[0.08em] px-2.5 h-6 shrink-0 ${className ?? ""}`}
    >
      <BadgeCheck className="size-3 text-navy shrink-0" strokeWidth={2.25} />
      <span>LOCAL PICK</span>
    </span>
  );
}
