"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageSquareQuote, RotateCcw } from "lucide-react";
import { ModuleIntro } from "@/components/workspace/module-header";
import { useFocusOnMap } from "@/components/workspace/use-planning";
import { findPlace } from "@/lib/places/registry";
import { PERSPECTIVES_META } from "@/lib/reviews/data/summary";
import { planStatus } from "@/lib/reviews/plan";
import { PERSPECTIVE_MODES, departmentsWithPerspectives, type PerspectiveMode } from "@/lib/reviews/select";
import { DATASET_LICENSE_URL, DATASET_URL, type Perspective } from "@/lib/reviews/types";
import { useKaiStore } from "@/lib/store";
import {
  addPerspectivePlaceToPlan,
  changePerspectiveFilter,
  dismissPerspective,
  ensurePerspective,
  loadPerspectivePool,
  showNextPerspective,
} from "@/stores/perspective-actions";
import { useTravelStore } from "@/stores/travel-store";
import { PerspectiveCard } from "./perspective-card";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

/**
 * The LOCAL PERSPECTIVES module: one place at a time, seen through an exact
 * excerpt from a synthetic Salvadoran persona's travel narrative (NVIDIA
 * Nemotron-Personas-El-Salvador), always tied to a place KAI has verified.
 * For travelers who don't know where to go yet, want a surprise, or want to
 * get away from the capital. Adding a place uses the same approval flow as
 * Suggestions, so it lands in the itinerary's "ready to schedule" tray.
 */
export function PerspectivesPanel() {
  const visible = useKaiStore((s) => s.openPanels.includes("perspectives") || s.mobilePanel === "perspectives");
  const notice = useKaiStore((s) => s.perspectiveNotice);
  const focusedDestinationId = useKaiStore((s) => s.focusedDestinationId);
  const showToast = useKaiStore((s) => s.showToast);
  const currentId = useTravelStore((s) => s.currentPerspectiveId);
  const filter = useTravelStore((s) => s.perspectiveFilter);
  const approvedDestinations = useTravelStore((s) => s.approvedDestinations);
  const itineraryStops = useTravelStore((s) => s.itineraryStops);
  const showOnMap = useFocusOnMap();

  const [pool, setPool] = useState<Perspective[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Load the perspectives the first time the panel is actually shown.
  useEffect(() => {
    if (!visible || pool) return;
    let cancelled = false;
    loadPerspectivePool()
      .then((loaded) => {
        if (cancelled) return;
        setPool(loaded);
        setLoadFailed(false);
        ensurePerspective(loaded);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, pool, attempt]);

  const departments = useMemo(() => (pool ? departmentsWithPerspectives(pool, findPlace) : []), [pool]);
  const current = pool?.find((p) => p.id === currentId);
  const place = current ? findPlace(current.destinationId) : undefined;
  const status = place
    ? planStatus(
        place.id,
        approvedDestinations.map((d) => d.id),
        itineraryStops.map((s) => s.destinationId),
      )
    : "none";

  function selectMode(mode: PerspectiveMode) {
    if (!pool) return;
    changePerspectiveFilter(
      mode === "region" ? { mode, department: filter.department ?? departments[0] } : { mode },
      pool,
    );
  }

  function noticeText(): string | null {
    if (notice === "recycled") return "You've seen every perspective for this view — showing one again.";
    if (notice === "relaxed") {
      return filter.mode === "region"
        ? `No new perspective about places in ${filter.department} — here's one from elsewhere.`
        : "Nothing new outside the capital right now — here's one from anywhere.";
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <ModuleIntro description="Not sure where to go? See places that synthetic Salvadoran personas mention in their travel narratives — each one a place Kai has verified." />

      <div role="group" aria-label="What kind of perspective" className="flex flex-wrap gap-1.5">
        {PERSPECTIVE_MODES.map(({ mode, label }) => {
          const active = filter.mode === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              disabled={!pool}
              onClick={() => selectMode(mode)}
              className={`h-9 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150 disabled:opacity-50 ${focusRing} ${
                active ? "bg-lime text-navy" : "border border-line text-steel hover:bg-navy-700 hover:text-pale"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {filter.mode === "region" && departments.length > 0 && (
        <label className="flex items-center gap-2 text-xs font-medium text-steel">
          Department
          <select
            value={filter.department ?? departments[0]}
            onChange={(e) => pool && changePerspectiveFilter({ mode: "region", department: e.target.value }, pool)}
            className={`h-9 flex-1 rounded-full border border-line bg-navy-800 px-3 text-[13px] text-pale ${focusRing}`}
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
      )}

      {noticeText() && <p className="text-xs italic text-muted">{noticeText()}</p>}

      {loadFailed ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-line px-6 py-8 text-center">
          <p className="text-sm font-medium text-pale">Local Perspectives couldn&apos;t load.</p>
          <button
            type="button"
            onClick={() => {
              setLoadFailed(false);
              setAttempt((n) => n + 1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full bg-blue h-10 px-4 text-sm font-semibold text-white hover:bg-blue-hover ${focusRing}`}
          >
            <RotateCcw className="size-4" strokeWidth={2.25} />
            Try again
          </button>
        </div>
      ) : !pool ? (
        <div aria-busy="true" className="h-72 animate-pulse rounded-[20px] border border-line bg-navy-800/60" />
      ) : current && place ? (
        <PerspectiveCard
          key={current.id}
          perspective={current}
          place={place}
          status={status}
          isFocused={focusedDestinationId === place.id}
          onShowOnMap={() => showOnMap(place.id)}
          onAdd={() => {
            const before = addPerspectivePlaceToPlan(place);
            showToast(
              before === "none"
                ? `Added ${place.name} — it's ready to schedule in your itinerary`
                : `${place.name} is already in your plan`,
            );
          }}
          onNext={() => showNextPerspective(pool)}
          onDismiss={() => dismissPerspective(current.id, pool)}
        />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-line bg-navy-800/50 px-6 py-8 text-center">
          <MessageSquareQuote className="size-6 text-lime" strokeWidth={2} />
          <p className="text-sm font-medium text-pale">
            {notice === "empty" ? "You've gone through every perspective." : "No perspective to show yet."}
          </p>
          <p className="max-w-sm text-xs leading-5 text-steel">
            Places already in your plan or passed on aren&apos;t repeated here. Start over to see the ones you skipped.
          </p>
          <button
            type="button"
            onClick={() => {
              useTravelStore.setState({ dismissedPerspectiveIds: [], perspectiveHistory: [] });
              showNextPerspective(pool);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full bg-blue h-10 px-4 text-sm font-semibold text-white hover:bg-blue-hover ${focusRing}`}
          >
            <RotateCcw className="size-4" strokeWidth={2.25} />
            Start over
          </button>
        </div>
      )}

      <footer className="flex flex-col gap-1.5 border-t border-line pt-3 text-[11px] leading-4 text-muted">
        <p>
          Source:{" "}
          <a href={DATASET_URL} target="_blank" rel="noreferrer" className="font-semibold text-blue-soft hover:underline">
            Nemotron-Personas-El-Salvador
          </a>{" "}
          by NVIDIA and WideLabs, on Hugging Face, licensed{" "}
          <a href={DATASET_LICENSE_URL} target="_blank" rel="noreferrer" className="font-semibold text-blue-soft hover:underline">
            {PERSPECTIVES_META.license}
          </a>
          .
        </p>
        <p>
          Kai quotes these excerpts verbatim from {PERSPECTIVES_META.rowsFetched.toLocaleString("en-US")} of the dataset&apos;s{" "}
          {PERSPECTIVES_META.totalRows.toLocaleString("en-US")} rows and matches the places they mention to its verified
          places; that selection and matching is Kai&apos;s adaptation of the dataset. The personas are synthetic: they
          don&apos;t describe real people, don&apos;t represent El Salvador&apos;s population, and their narratives
          aren&apos;t authoritative facts about places.
        </p>
      </footer>
    </div>
  );
}
