import type { ReactNode } from "react";

type ModuleIntroProps = {
  description: string;
  action?: ReactNode;
};

/** One-line explanation plus the module's main action, under the panel header. */
export function ModuleIntro({ description, action }: ModuleIntroProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <p className="min-w-0 flex-1 basis-48 text-[13px] leading-5 text-steel">{description}</p>
      {action}
    </div>
  );
}
