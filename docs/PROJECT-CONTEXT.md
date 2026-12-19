# KAI Travel Planner — Project Context

> Reference for future Claude Code sessions. Written from a code audit on 2026-12-19, branch
> `feature/developer-destination-images` (HEAD `607b5cc`). It describes the code as it is, not as it was
> planned. Evidence labels used below:
> **[code]** read in the source · **[ran]** executed in the audit · **[not verified]** could not be checked.
> Related docs (not duplicated here): `README.md` (Local Perspectives data + attribution), `DESIGN.md` (visual
> design system; written for an earlier Gemini-driven build, may lag the UI), `docs/DEVELOPER-MODE.md`
> (Supabase setup), `AGENTS.md` (Next.js 16 warning), `PROMPT-GEMINI.md` (historical, ignore).

---

## START HERE

**What KAI is.** An AI-assisted trip planner for El Salvador ("AI guided by real locals"). A traveler chats; KAI
suggests verified places; they approve them; KAI arranges approved places into an editable day-by-day itinerary shown
over a map. English UI. Everything the traveler does is stored in their browser (localStorage), there are no user accounts.

**How it is organized.** Next.js 16 App Router. `/` is a marketing home. `/plan` is the product: a map-first workspace
(`components/workspace/planning-workspace.tsx`) where **Map** is always the base layer and **Chat, Suggestions,
Local Perspectives, Itinerary** float above it as panels (desktop) or one bottom sheet (mobile). State lives in two
Zustand stores. `/admin/*` is an owner-only "Developer Mode" backed by Supabase for destination photos.

**Read these first.**
1. `types/travel.ts` — `Destination`, `ItineraryStop`, `TravelerContext`.
2. `stores/travel-store.ts` — the persisted session (suggested / approved / rejected / stops).
3. `stores/planning-actions.ts` — every cross-cutting planning operation (`buildItinerary`, `addToItinerary`, …).
4. `lib/planning-state.ts` — derives "pending / ready to schedule / planned / passed".
5. `lib/places/registry.ts` — the single lookup for every place (`findPlace`, `getAllPlaces`).
6. `components/workspace/planning-workspace.tsx` + `map-canvas.tsx` + `components/itinerary/itinerary-map.tsx`.

**Rules before changing architecture.**
- Next.js here is **16.4.6 with `cacheComponents: true`**; it differs from older Next. Read
  `node_modules/next/dist/docs/` before writing routing/caching/auth code (`AGENTS.md`). `middleware` is now `proxy.ts`;
  request-time data (cookies) must sit behind `<Suspense>`.
- **Destination ids are the stable key** (`el-tunco`, `osm-node-…`, `wd-Q…`). Never key anything by name.
- A destination's lifecycle is **derived**, not stored as a status field (see §3). Don't add a parallel status field.
- Reuse `stores/planning-actions.ts` for plan changes; do not mutate `itineraryStops` ad hoc.
- The AI planner may only select ids that exist in the registry (validated in `lib/planner/validate.ts`).
- Two unrelated types are both called `Destination`: `types/travel.ts` (the real catalog) and `lib/destinations.ts`
  (7-item homepage mock, different ids, used only by `/trips/*` sample). Don't mix them.
- `kai-travel-planner/` (untracked, nested copy of an old version) must be left alone; `tsconfig.json` excludes it.
- Never commit `.env*` (only `.env.example`). Secrets: names only in docs.

**How to verify a change.**
```
npm test            # node --test over lib/**/*.test.ts  (143 tests)
npx tsc --noEmit
npx eslint .        # 0 errors expected (5 pre-existing warnings)
npm run build
```
UI/map behavior has **no automated tests**; verify in a browser at `/plan` (desktop and a narrow viewport).

---

## 1. Architecture

### 1.1 Stack  [code: package.json]
Next.js 16.4.6 (Turbopack, `cacheComponents`, `partialPrefetching`) · React 19.3.0 · TypeScript 5 · Tailwind CSS 4.3.3
(tokens in `app/globals.css`, no tailwind config) · Zustand ^5.1 (`persist`) · Leaflet ^1.9 (imperative, **not** react-leaflet
in the workspace map) · lucide-react · GSAP/motion (home page only) · `@supabase/supabase-js` ^2.120 + `@supabase/ssr` ^0.12 ·
`server-only`. Tests: Node's built-in runner with a custom TS loader (`scripts/register-test-loader.mjs`).

### 1.2 Folders
```
app/            routes: / , /plan , /trips/surf-and-volcanoes-3d , /admin/* , /auth/callback , /api/*
components/     workspace/ chat/ discovery/ itinerary/ perspectives/ map/ layout/ home/ admin/ destination/ reactbits/ providers/
lib/            pure logic: places/ planner/ discovery/ reviews/ destination-images/ supabase/ admin/ + helpers, *.test.ts
stores/         travel-store.ts (persisted session), planning-actions.ts, perspective-actions.ts
types/travel.ts domain types
supabase/migrations/0001_destination_images.sql
scripts/        data importers (places, personas, department boundaries), admin-login-link.mjs, test loader
proxy.ts        guards /admin/*
docs/           DEVELOPER-MODE.md, PROJECT-CONTEXT.md
```

### 1.3 Next.js shape
- `app/layout.tsx`: fonts, `AppShell` (sidebar/nav/toast; skipped for `/` and `/admin*`), `SessionHydrationGate`.
- `SessionHydrationGate` rehydrates the persisted travel store **after mount** (`skipHydration: true`) and hides children
  until done (skipped on `/` and `/admin*`).
- `/plan` renders `PlanningWorkspace` (client). `/` is static marketing. `/trips/surf-and-volcanoes-3d` is a read-only
  sample from `lib/trips.ts` + `lib/destinations.ts` (never touches the real session).
- API routes (all `app/api/*/route.ts`): `planner`, `discover`, `destination-images`, `admin/*`. `proxy.ts` matcher: `/admin/:path*`.
- Build output at audit: all pages static (`○`) except API routes and `/auth/callback` (`ƒ`) [ran: `npm run build`].

### 1.4 Types  [code: types/travel.ts]
- `Destination`: `id, name, location, description, categories[], area?, vibe?, provenance?('curated'|'discovered'), department?, kind?,
  source?{provider,id,url,checkedAt}, notability?, tags[], estimatedVisitDuration, estimatedVisitDays, estimatedCost?,
  practicalConsiderations?, imageUrl? (declared, **never used**), latitude?, longitude?`.
- `ItineraryStop`: `{ id: "stop-<destinationId>", destinationId, day, order, suggestedArrivalTime?, notes?, status }`
  where `status` is `planned|confirmed|skipped|completed` — **only `"planned"` is ever written** [code: grep].
- `TravelerContext`, `ConversationMessage` (`action?: {type:'open-perspectives', filter}`), `DestinationCategory`, `DestinationArea`.
- Planner types in `lib/planner/types.ts` (`PlannerRequest/Response`, `DiscoverySearch`, `SuggestionSource = 'ai'|'basic'|'starter'`).

### 1.5 Destination catalog and data sources
`lib/places/registry.ts` merges three layers (curated first, de-duplicated by id):
1. **Curated**: `lib/destination-catalog.ts` — 22 hand-written places with local tips. Also the only set the AI prompt lists in full.
2. **Imported**: `lib/places/discovered-data.ts` — generated by `npm run import:places` from OpenStreetMap + Wikidata
   (282 entries: 218 `osm-*`, 64 `wd-*`; some `viewpoint`s filtered at load by `isRecognizableViewpoint`). Categories/tags/visit length
   are re-derived from `kind` at load (`withKindMetadata`, `lib/discovery/kinds.ts`). Do not hand-edit (file says so).
3. **Session** (live discovery): places fetched during the session via `/api/discover`, kept in the travel store
   (`discoveredPlaces`) and exposed to the registry through `setSessionPlacesProvider` (wired in `stores/planning-actions.ts`).
`findPlace(id)` and `getAllPlaces()` are the lookups. Server code (API routes) only sees layers 1–2 (session places live in the browser).

### 1.6 External integrations
| Integration | Where | Status |
|---|---|---|
| NVIDIA Nemotron chat completions (`NVIDIA_API_KEY`, optional `NVIDIA_MODEL`, `NVIDIA_API_BASE_URL`, `NVIDIA_ENABLE_THINKING`, `NVIDIA_TIMEOUT_MS`) | `app/api/planner/route.ts`, `lib/planner/nemotron.ts` | Implemented; request/response contract covered by mocked tests. **Live model quality not verified in this audit.** |
| OpenStreetMap Overpass + Wikidata SPARQL | `lib/discovery/*`, `app/api/discover/route.ts` (1 h in-memory cache per server instance) | Implemented, fixture-tested. **Live availability not verified.** |
| Esri "Light Gray Canvas" tiles | `lib/map-tiles.ts` | In use, keyless; Esri expects an account for production traffic (comment in file). |
| NVIDIA Nemotron-Personas-El-Salvador (Hugging Face) | `scripts/import-personas.ts` → `lib/reviews/data/` | Offline import; output is committed. CC BY 4.0; see README. |
| Supabase (Auth, Postgres, Storage) | §5 | Implemented for destination photos only. |

### 1.7 AI / Nemotron — what actually works  [code + tests, not live]
- Chat → `callPlanner(buildPlannerRequest(msg))` (`lib/planner/client.ts`) → `POST /api/planner` → Nemotron → JSON parsed and
  validated (`lib/planner/validate.ts`, ids checked against the registry, one retry with a correction prompt) →
  `applyPlannerResponse` (pure, `lib/planner/apply.ts`) → `commitPlannerOutcome` (store actions).
- Without `NVIDIA_API_KEY` (503) or on failure (502/timeout), the chat **falls back to keyword matching**
  (`lib/conversation-turn.ts`, `lib/extract-travel-info.ts`, `lib/discover-destinations.ts`) and says so in the reply.
- The planner can: update traveler context, set the active search, replace suggestions, approve places, build/add/remove itinerary
  stops, and point to Local Perspectives. It cannot invent places; unknown ids are dropped and logged.
- Live discovery (`discoverMoreIfThin`) runs after an AI search returns fewer than 4 results.
- `pipeline.test.ts` / `nemotron.test.ts` use mocked fetch; no test calls the real API.

---

## 2. State management (Zustand)

### 2.1 `stores/travel-store.ts` — `useTravelStore` (persisted in `localStorage` key `kai-travel-session`)
State: `travelerContext, suggestedDestinations, approvedDestinations, rejectedDestinationIds, itineraryStops, conversationMessages,
isPlanning (not persisted), activeSearch, suggestionReasons, suggestionSource, discoveredPlaces, currentPerspectiveId,
perspectiveHistory, dismissedPerspectiveIds, perspectiveFilter`.
Actions that matter for destinations:
| Action | Effect |
|---|---|
| `showSuggestions({suggestions,reasons,source})` / `setSuggestedDestinations` | replace the suggestion list (+ reasons/source) |
| `approveDestination(d)` | append `d` to `approvedDestinations` **if its id is not already there**; remove id from `rejectedDestinationIds` |
| `rejectDestination(id)` | add id to `rejectedDestinationIds` (no duplicates); remove from `approvedDestinations`. **Does not touch `itineraryStops`.** |
| `removeApprovedDestination(id)` | remove from `approvedDestinations` only (stops untouched) |
| `addItineraryStop(stop)` | append, **ignored if a stop with the same `stop.id` exists** |
| `removeItineraryStop(stopId)` / `reorderItineraryStops(stops)` | remove / replace the whole array (also used for build) |
| `addDiscoveredPlaces(places)` | session places, de-duplicated by id |
| `clearSession()` | reset to initial state and wipe storage |

### 2.2 `lib/store.ts` — `useKaiStore` (UI only, **not** persisted)
`openPanels` (desktop, several at once; `suggestions` and `perspectives` share one slot via `SHARED_SLOT`), `mobilePanel` +
`mobileSheetExpanded`, `focusedDestinationId` + `focusRequest` (counter so re-selecting the same place re-centers), `fitRequest`,
`toastMessage` (auto-clears 2.6 s), `pendingPrompt` (typed on home, sent when `/plan` opens), `perspectivePreview`, `perspectiveNotice`.
`focusDestination(id)` is what both lists and map markers call.

### 2.3 Action modules (not stores)
- `stores/planning-actions.ts` — reads `useTravelStore.getState()` at call time: `refreshSuggestions`, `buildItinerary`, `addToItinerary`,
  `getDiscoveryExcludeIds`, `basicMatchReasons`, `getPlannerSnapshot`, `buildPlannerRequest`, `discoverMoreIfThin`, `commitPlannerOutcome`.
- `stores/perspective-actions.ts` — Local Perspectives selection/open/dismiss + `addPerspectivePlaceToPlan`.
- `lib/planning-state.ts` — pure `getPlanningState(...)`; hook `usePlanningState()` in `components/workspace/use-planning.ts`.

---

## 3. Destination lifecycle (audited, nothing invented)

There is **no `status` field on a destination.** The state is derived from membership in four collections:

| State | Where it is stored | How it becomes true |
|---|---|---|
| **Suggested (pending)** | `suggestedDestinations`, and id in neither approved nor rejected | `showSuggestions` (chat/AI, basic matching, refresh, live discovery) |
| **Approved ("Ready to schedule")** | `approvedDestinations`; shown as "ready" when no stop references it | `approveDestination` (Suggestions "Approve"; Perspectives "Add"; AI planner `approve`) |
| **Planned** | an `ItineraryStop` with that `destinationId` (stop `status` is always `"planned"`) | `buildItinerary` (all approved) or `addToItinerary` (one) |
| **Passed** | id in `rejectedDestinationIds` | `rejectDestination` (Suggestions "Pass"); un-pass only happens implicitly if the place is approved later |

Derivation (`lib/planning-state.ts`): `pendingSuggestions` = suggested ∖ approved ∖ rejected; `readyToSchedule` = approved ∖ planned.
`counts` = pending / shortlisted / planned / readyToSchedule / passed. `nextAction` picks one hint (tell-kai → discover → approve → build →
add-unplanned → review) shown in `TripStatusBar`.

Transitions that exist:
- Suggested → Approved: SuggestionCard "Approve" (`suggestions-panel.tsx`: `approveDestination` + toast), Perspectives "Add to itinerary",
  AI planner `approve` (also when it says "add X to my trip").
- Suggested → Passed: SuggestionCard "Pass". Passed places are excluded from future suggestions (`getDiscoveryExcludeIds`).
- Approved → Planned: "Build my itinerary" (no stops yet → regenerates **all** approved), or per-place **"Add"** in the "Ready to schedule"
  tray (only rendered when an itinerary already exists). The AI planner does the equivalent in `apply.ts` (approve if needed; if stops
  exist → `add`, else → `build`).
- Planned → Approved (ready): remove the stop (`removeItineraryStop`); the place stays approved and reappears in the tray.
- Approved → (nothing): `removeApprovedDestination` (X in the tray).

Map markers mirror this (`itinerary-map.tsx#deriveLayers`): numbered/day-colored **planned** pins joined by a dashed line;
**ready** pins (approved, unscheduled); **suggested** pins (pending only); a lime **perspective** pin for the Local Perspectives place.
A place appears once, highest state wins.

**Sync mechanism.** All modules subscribe to the same store slices, so there is no manual sync. `MapCanvas` computes
`stops = resolveItineraryStops(...)`, `readyToSchedule`, `pendingSuggestions` from the store and passes them to the map; clicking a
marker calls `useKaiStore.focusDestination(id)`, which highlights the card/row in the lists; list "show on map" buttons call the same.

**Known inconsistencies (code facts, not fixed):** (a) `rejectDestination` and `removeApprovedDestination` leave any itinerary stop for
that place in place; the stop is still resolved via `findPlace`. (b) `addToItinerary` itself does not require the place to be approved.
(c) `ItineraryStop.status` values other than `"planned"` are unused.

---

## 4. Modules and how they talk

| Module | Entry component | Reads | Writes / actions |
|---|---|---|---|
| **Map** | `workspace/map-canvas.tsx` → `itinerary/itinerary-map.tsx` | store: approved, stops, suggestions (via `usePlanningState`), `focusedDestinationId`, `perspectivePreview` | `focusDestination` on marker click |
| **Chat** | `chat/chat-panel.tsx` | conversation, `isPlanning` | `/api/planner` → `commitPlannerOutcome`; basic fallback; may call `openLocalPerspectives` |
| **Suggestions** | `discovery/suggestions-panel.tsx` + `suggestion-card.tsx` | pending suggestions, reasons, source | `approveDestination`, `rejectDestination`, `refreshSuggestions`, `focusDestination`, `openLocalPerspectives` |
| **Local Perspectives** | `perspectives/perspectives-panel.tsx` + `perspective-card.tsx` | persona pool (lazy JSON), filter, history | `addPerspectivePlaceToPlan` (= approve if not already approved/planned), `setPerspectivePreview` (pins place on map) |
| **Itinerary** | `itinerary/itinerary-planner.tsx` + `itinerary-stop-row.tsx` | approved, stops, readyToSchedule | `buildItinerary`, `addToItinerary`, `removeItineraryStop`, `reorderItineraryStops` (via `lib/edit-itinerary.ts`), `removeApprovedDestination` |

Panels are placed by `planning-workspace.tsx` (CSS grid on desktop, one bottom sheet on mobile) with `workspace-panel.tsx` chrome and
`trip-status-bar.tsx` (progress + next action). Navigation between modules: `useModuleNavigation()` / `useFocusOnMap()` in
`components/workspace/use-planning.ts`. Each panel stays mounted (only repositioned) so drafts/scroll survive.

---

## 5. Supabase and Developer Mode  [code; end-to-end not verified by Claude]

- **Purpose:** owner-only management of destination photos. Public pages read photos; only the owner writes.
- **Schema:** `supabase/migrations/0001_destination_images.sql` — table `destination_images` (PK `destination_id`; `image_url` xor
  `storage_path`; `alt_text, source, photographer, license, updated_at, updated_by`), RLS on, public `select` policy, column-level grants
  (public cannot read `updated_by`), public bucket `destination-images` (5 MB, jpeg/png/webp).
- **Auth:** Supabase email magic link. `POST /api/admin/login` sends the link only for emails in `ADMIN_EMAILS` (same response for others).
  `GET /auth/callback` accepts `?code` (PKCE) **or** `?token_hash&type=magiclink|email` (links made by `scripts/admin-login-link.mjs`, no email),
  then requires `isAdminEmail`, else signs out. `proxy.ts` redirects `/admin/*` without a session; the page and **every** admin API call
  re-verify with `getUser()` + allowlist (`lib/admin/auth.ts`).
- **Admin API** (all owner-checked): `GET /api/admin/destinations` (server-side search/filter/pagination over the registry joined with image rows),
  `POST …/[id]/upload-url` (validates type/size, returns a signed upload token), `PUT/DELETE …/[id]/image` (validates, upserts/deletes, removes replaced
  uploads, `revalidateTag('destination-images','max')`). Writes use the service-role client (`lib/supabase/server.ts`).
- **Public read:** `GET /api/destination-images` → `{destinationId: {url, alt, source, photographer, license, updatedAt}}`, `'use cache'` tagged
  `destination-images`, CDN `s-maxage=60`. Client: `lib/destination-images/client.ts` (shared fetch + `useDestinationImage`), rendered by
  `components/destination/destination-photo.tsx` (`next/image` for allowlisted hosts, plain referrer-less `<img>` for `IMAGE_EXTRA_HOSTS`,
  fallback placeholder). Used in **SuggestionCard**, **ItineraryStopRow**, and the **map popup** (`popupContent`, built when the popup opens).
  **Not** shown in the Perspectives card, the ready-to-schedule tray, or the sample trip.
- **Env var names** (values never in repo): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only),
  `ADMIN_EMAILS`, optional `IMAGE_EXTRA_HOSTS`; planner: `NVIDIA_API_KEY` (+ optional `NVIDIA_*`). `.env.example` lists them.
- **Temporary diagnostics still in code:** `lib/supabase/diagnostics.ts` (+ call in `app/api/admin/login/route.ts`) logs which of the four required
  env vars are missing, names/booleans only. Remove once Developer Mode is confirmed working. `lib/supabase/safe-error.ts` (sanitized error logging
  for the login route) is intended to stay.
- **Known limits:** Supabase's built-in email is rate limited (we hit `over_email_send_rate_limit`); use custom SMTP or the link script.
  Places found by live discovery are not in the server registry, so they cannot be edited in admin.

---

## 6. Map and Leaflet  [code]
- Imperative Leaflet in `itinerary/itinerary-map.tsx` (client-only via `next/dynamic` in `map-canvas.tsx`). The map is created and destroyed inside
  one effect (needed for Strict Mode and Next `<Activity>`); markers/route are rebuilt in a second effect whenever stops/ready/suggested/perspective change.
- Markers are `L.divIcon`s. Popups are **HTML strings** (`popupHtml` → function evaluated on open, `bindPopup(fn, {className:'kai-map-popup'})`); there
  is **no React inside popups** and no event handling in them today.
- `useMapInsets` measures the area covered by panels (`data-map-occluder`) so framing/flyTo/popup auto-pan use the visible region.
- Basemap in `lib/map-tiles.ts`; `lib/destroy-leaflet-map.ts` makes teardown safe. `components/map/trip-map*.tsx` is a separate (react-leaflet) map for the sample trip only.

---

## 7. Existing destination actions (for the planned popup button)

| Goal | UI today | Function |
|---|---|---|
| Approve a suggested place | SuggestionCard **Approve** button | inline in `suggestions-panel.tsx`: `useTravelStore.approveDestination(d)` then `showToast("Approved … ready to schedule")` |
| Approve from Perspectives | PerspectiveCard add button | `addPerspectivePlaceToPlan(d)` in `stores/perspective-actions.ts` (approves only if status is `none`; returns prior `PlanStatus`) |
| Put one approved place on a day | "Add" in Ready-to-schedule tray (only if itinerary exists) | `addToItinerary(d)` in `stores/planning-actions.ts` → returns day, or `undefined` if already planned; UI then shows `Added X to day N` |
| Build the whole itinerary | "Build my itinerary" (no stops yet) / "Rebuild from approved" | `buildItinerary()` → `generateItinerary(approved, context)` replaces all stops |
| Chat "add X" | AI planner | `commitPlannerOutcome` → `approveDestination` + `addToItinerary`/`buildItinerary` per `apply.ts` rule: approve if needed; stops exist → add; none → build |

**`addToItinerary(destination)` details.** Reads state at call time. Returns `undefined` (no-op) if any stop already has this `destinationId`.
Otherwise day = 1 if no stops; else the last day if it has fewer than `MAX_STOPS_PER_DAY` (2) stops, else last day + 1, capped at
`travelerContext.durationDays` when known. Creates `{ id: "stop-<destinationId>", destinationId, day, order, status: "planned" }` via
`addItineraryStop` (a second guard ignores duplicate `stop.id`).

**Duplicate protection (three layers):** `approveDestination` ignores an already-approved id; `addToItinerary` returns early if a stop references the
id; `addItineraryStop` ignores an existing `stop.id`. `buildItinerary` rebuilds from the approved list (no duplicates by construction).

**Recommendation for the popup button (design note, not implemented).** Reuse, don't re-implement:
1. Extract the approve-then-schedule rule that already exists in `lib/planner/apply.ts` (approve if not approved; if `itineraryStops.length > 0` →
   `addToItinerary`, else `buildItinerary`) into one exported helper in `stores/planning-actions.ts`, and have the SuggestionCard/Perspectives/popup
   call it. Today the Suggestion "Approve" handler is inline in a component, which is the only reason a popup would be tempted to duplicate it.
2. The popup needs DOM wiring, since popups are HTML strings: either return a DOM node from the `bindPopup` function with a click listener that
   calls that helper (+ `showToast`), or render with a React portal on `popupopen`. Button state should come from the same derivation
   (`getPlanningState` / `planStatus`) so it shows Approve / Add to itinerary / "In your itinerary".
3. Files likely touched: `components/itinerary/itinerary-map.tsx` (popup content + event wiring; needs the plan status for each place),
   `components/workspace/map-canvas.tsx` (pass plan status/callbacks), `stores/planning-actions.ts` (shared helper), and optionally
   `components/discovery/suggestions-panel.tsx` + `stores/perspective-actions.ts` (to call the shared helper). `lib/store.ts` only if new UI state is needed.

---

## 8. File inventory

Importance: **H** = change with care / central, **M** = module-specific, **L** = peripheral.

| File | Responsibility | Used by | Imp. |
|---|---|---|---|
| `types/travel.ts` | Domain types | almost everything | H |
| `stores/travel-store.ts` | Persisted session store | all modules | H |
| `lib/store.ts` | UI store (panels, focus, toast) | workspace, map, lists | H |
| `stores/planning-actions.ts` | Planning operations, planner request/commit, live discovery | chat, suggestions, itinerary, status bar | H |
| `stores/perspective-actions.ts` | Perspectives flow + add-to-plan | perspectives panel, suggestion card | M |
| `lib/planning-state.ts` | Derives pending/ready/planned/passed + next action | `use-planning`, status bar | H |
| `lib/places/registry.ts` | Unified place lookup | planner, map, itinerary, API | H |
| `lib/destination-catalog.ts` | 22 curated places | registry, planner prompt, tests | H |
| `lib/places/discovered-data.ts` | 282 generated OSM/Wikidata places (do not edit) | registry | M |
| `lib/discovery/*` | Kinds, geo, normalize, sources, live discovery | `/api/discover`, importer | M |
| `lib/planner/*` | Prompt, Nemotron client, validation, `apply.ts`, search | `/api/planner`, chat, store actions | H |
| `lib/generate-itinerary.ts`, `lib/edit-itinerary.ts`, `lib/resolve-itinerary-stops.ts` | Day layout, edits, stop→destination | itinerary, map | H |
| `components/workspace/planning-workspace.tsx` | Panel layout over map | `/plan` | H |
| `components/workspace/map-canvas.tsx` | Feeds the map from the stores | workspace | H |
| `components/itinerary/itinerary-map.tsx` | Leaflet map, markers, popups, framing | map-canvas | H |
| `components/workspace/use-planning.ts`, `use-map-insets.ts` | Planning hook, module navigation, focus, map insets | most panels | H |
| `components/discovery/suggestions-panel.tsx`, `suggestion-card.tsx` | Suggestions UI, approve/pass | workspace | H |
| `components/itinerary/itinerary-planner.tsx`, `itinerary-stop-row.tsx` | Tray + day plan UI | workspace | H |
| `components/perspectives/*`, `lib/reviews/*` | Local Perspectives UI + selection/matching | workspace | M |
| `components/chat/chat-panel.tsx` | Chat UI, planner turn orchestration | workspace | H |
| `components/workspace/trip-status-bar.tsx`, `workspace-panel.tsx` | Status/next action; panel chrome | workspace | M |
| `components/layout/*`, `components/providers/session-hydration-gate.tsx` | Shell, nav, store rehydration | layout | M |
| `components/destination/destination-photo.tsx` | Single photo renderer + fallback | suggestion card, stop row, admin | M |
| `lib/destination-images/*` | Types, host policy, validation, repo, client cache | admin API, public API, photo component | M |
| `lib/supabase/*`, `lib/admin/*`, `proxy.ts`, `app/api/admin/*`, `app/auth/callback` | Auth, owner check, admin API | Developer Mode | M |
| `components/admin/*`, `app/admin/*` | Admin UI | owner | M |
| `app/api/planner`, `app/api/discover`, `app/api/destination-images` | Server routes | client | M |
| `components/home/*`, `components/reactbits/*`, `lib/home-content.ts` | Marketing home | `/` | L |
| `lib/destinations.ts`, `lib/trips.ts`, `components/trip/*`, `components/map/trip-map*` | Homepage mock + sample trip | `/trips/*` | L |
| `scripts/*` | Importers, admin link script, test loader | npm scripts | L |

---

## 9. Current status

**Finished (code present, tests where noted):** map-first workspace; AI planner pipeline with keyword fallback (mocked-tested); suggestions
approve/pass; itinerary build/add/reorder/move/remove; live discovery plumbing (fixture-tested); Local Perspectives; home page; Developer Mode code
(auth, admin UI, storage, public photo integration; helper logic unit-tested).
**Partially implemented / unverified:** Developer Mode against a real Supabase project (login hit email rate limits; photo upload/replace/delete,
cache refresh and public display **not confirmed by Claude**); Nemotron and OSM/Wikidata **live** behavior; photos not shown in Perspectives/tray;
`ItineraryStop.status` and `Destination.imageUrl` are dead fields.
**Pending / not built:** add-to-itinerary from the map popup; automated UI/e2e tests; mobile/desktop visual regression; custom SMTP for Supabase.
**Known problems:** the inconsistencies in §3; temporary diagnostics (§5); 5 ESLint warnings (`<img>` in `reactbits`, `window.location` in admin);
`DESIGN.md`/`PROMPT-GEMINI.md` may not match the current UI; Esri tiles are keyless-for-dev only.

**Tests [ran, 2026-12-19]:** `npm test` → 143 pass / 0 fail across 14 files (`lib/**/*.test.ts`): planner (nemotron, pipeline, search, validate),
discovery, discovery-flow, planning-state, conversation-context, extract-travel-info, reviews, create-id, destination-images, supabase diagnostics/safe-error.
`npx tsc --noEmit` clean · `npx eslint .` 0 errors / 5 warnings · `npm run build` succeeds. **No** component, store-action or browser tests exist.

**Commands:** `npm run dev` · `npm test` · `npm run build` · `npm run lint` · `npm run import:places` · `npm run import:personas` ·
`npm run build:departments` · `node scripts/admin-login-link.mjs <site-url>` (prints a one-time owner sign-in link; treat as a credential).

**Git / deploy:** remotes `origin` = `CUBO-IA/kai-travel-planner`, `deploy` = `diegolf92/TravelPlannerSV` (Vercel builds from it; each pushed
branch gets a Preview). Local branches: `main`, `integration/hackathon-home` (base of current work), `feature/developer-destination-images`
(HEAD, pushed to `deploy`, **not merged**). Remote branches seen on `origin`: `main`, `integration/kai`, `integration/hackathon-home`,
`diego/kai-development`, `hackaton`, `memo/ui-kai`, `memo/ux-ui`. Promotion path to production is **not defined in the repo**
[not verified]; Vercel project name seen in deployment URLs: `travel-planner-sv`. Vercel env vars must be set per environment
(Preview/Production) and `NEXT_PUBLIC_*` need a rebuild to take effect.
