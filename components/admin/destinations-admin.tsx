"use client";

import { createClient } from "@supabase/supabase-js";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Link2, Loader2, LogOut, Search, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DestinationPhoto, creditLine } from "@/components/destination/destination-photo";
import type { DestinationImage } from "@/lib/destination-images/types";
import { ALLOWED_IMAGE_TYPES, IMAGE_BUCKET, MAX_IMAGE_BYTES } from "@/lib/destination-images/types";

type Item = {
  id: string;
  name: string;
  location: string;
  department: string;
  provenance: string;
  kind: string | null;
  description: string;
  image: DestinationImage | null;
  storagePath: string | null;
};
type Listing = { items: Item[]; total: number; page: number; pageSize: number; counts: { all: number; with: number } };
type Filter = "all" | "with" | "without";

const input = "h-10 w-full rounded-xl border border-line bg-navy-950 px-3 text-sm text-pale outline-none focus:border-lime";

export function DestinationsAdmin({ email }: { email: string }) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [listing, setListing] = useState<Listing | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmLeave, setConfirmLeave] = useState<string | null>(null);
  const dirtyRef = useRef(false);
  // Stable identity, and returns nothing: the Editor calls it from an effect.
  const setDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const key = `${debouncedQ}|${filter}|${page}|${reloadKey}`;
  const loading = loadedKey !== key;

  useEffect(() => {
    const ctrl = new AbortController();
    const params = new URLSearchParams({ q: debouncedQ, filter, page: String(page) });
    fetch(`/api/admin/destinations?${params}`, { signal: ctrl.signal })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = "/admin/login";
          return;
        }
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Could not load destinations.");
        setListing(body);
        setError(null);
      })
      .catch((e) => e.name !== "AbortError" && setError(e.message))
      .finally(() => !ctrl.signal.aborted && setLoadedKey(key));
    return () => ctrl.abort();
  }, [debouncedQ, filter, page, reloadKey, key]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => dirtyRef.current && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const selected = useMemo(() => listing?.items.find((i) => i.id === selectedId) ?? null, [listing, selectedId]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<Item | null>(null);
  const current = selected ?? (selectedId && selectedSnapshot?.id === selectedId ? selectedSnapshot : null);

  function select(id: string) {
    if (id === selectedId) return;
    if (dirtyRef.current) return setConfirmLeave(id);
    setSelectedId(id);
    const item = listing?.items.find((i) => i.id === id) ?? null;
    setSelectedSnapshot(item);
  }

  const totalPages = listing ? Math.max(1, Math.ceil(listing.total / listing.pageSize)) : 1;

  return (
    <div className="min-h-dvh bg-navy text-pale">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-navy/95 px-4 py-3 backdrop-blur">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-lime">KAI Developer Mode</p>
          <h1 className="font-display text-base font-semibold">Destination photos</h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="hidden sm:inline">{email}</span>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/admin/logout", { method: "POST" });
              window.location.href = "/admin/login";
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-steel hover:text-lime"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className={`min-w-0 ${current ? "hidden lg:block" : ""}`}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search destinations</span>
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or department…"
                className={`${input} pl-9`}
              />
            </label>
            <div role="tablist" aria-label="Filter" className="flex rounded-full border border-line p-0.5 text-xs font-semibold">
              {(["all", "without", "with"] as const).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => {
                    setFilter(f);
                    setPage(1);
                  }}
                  className={`h-9 flex-1 rounded-full px-3 ${filter === f ? "bg-lime text-navy" : "text-steel"}`}
                >
                  {f === "all" ? "All" : f === "with" ? "With photo" : "No photo"}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted" aria-live="polite">
            {listing ? `${listing.total} shown · ${listing.counts.with} of ${listing.counts.all} destinations have a photo` : "Loading…"}
          </p>

          {error && <p role="alert" className="mt-3 rounded-xl border border-danger/40 p-3 text-sm text-danger">{error}</p>}

          <ul className={`mt-3 space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {listing?.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => select(item.id)}
                  aria-current={item.id === selectedId}
                  className={`flex w-full items-center gap-3 rounded-[14px] border p-2 text-left ${
                    item.id === selectedId ? "border-lime bg-navy-700" : "border-line bg-navy-800 hover:border-lime/50"
                  }`}
                >
                  <DestinationPhoto
                    destinationId={item.id}
                    name={item.name}
                    override={item.image}
                    className="size-14 shrink-0"
                    sizes="56px"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {item.department} · {item.provenance === "curated" ? "Curated" : "Discovered"}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.image ? "bg-lime/20 text-lime" : "bg-navy-950 text-muted"
                    }`}
                  >
                    {item.image ? "Photo" : "No photo"}
                  </span>
                </button>
              </li>
            ))}
            {listing && listing.items.length === 0 && <li className="p-6 text-center text-sm text-muted">No destinations match.</li>}
            {!listing && loading && (
              <li className="flex justify-center p-8">
                <Loader2 className="size-5 animate-spin text-lime" />
              </li>
            )}
          </ul>

          <nav className="mt-4 flex items-center justify-between text-xs text-steel" aria-label="Pagination">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 disabled:opacity-40">
              <ChevronLeft className="size-4" /> Prev
            </button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 disabled:opacity-40">
              Next <ChevronRight className="size-4" />
            </button>
          </nav>
        </section>

        <aside className={`${current ? "" : "hidden lg:block"} min-w-0 lg:sticky lg:top-20 lg:self-start`}>
          {current ? (
            <Editor
              key={current.id + (current.image?.updatedAt ?? "")}
              item={current}
              onBack={() => {
                if (dirtyRef.current) return setConfirmLeave("");
                setSelectedId(null);
              }}
              onDirty={setDirty}
              onSaved={() => setReloadKey((k) => k + 1)}
            />
          ) : (
            <p className="rounded-[20px] border border-dashed border-line p-6 text-center text-sm text-muted">
              Select a destination to add or change its photograph.
            </p>
          )}
        </aside>
      </div>

      {confirmLeave !== null && (
        <Dialog
          title="Discard unsaved changes?"
          body="You have edits that were not saved."
          confirmLabel="Discard"
          onCancel={() => setConfirmLeave(null)}
          onConfirm={() => {
            dirtyRef.current = false;
            const id = confirmLeave || null;
            setSelectedId(id);
            setSelectedSnapshot(id ? (listing?.items.find((i) => i.id === id) ?? null) : null);
            setConfirmLeave(null);
          }}
        />
      )}
    </div>
  );
}

function Dialog(props: { title: string; body: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-[20px] border border-line bg-navy-800 p-5">
        <h2 id="dlg-title" className="font-display text-base font-semibold">{props.title}</h2>
        <p className="mt-1 text-sm text-steel">{props.body}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={props.onCancel} autoFocus className="h-10 rounded-full border border-line px-4 text-sm">Cancel</button>
          <button onClick={props.onConfirm} className="h-10 rounded-full bg-danger px-4 text-sm font-semibold text-navy">{props.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

type Draft = { mode: "file" | "url"; url: string; alt: string; source: string; photographer: string; license: string };

function initialDraft(item: Item): Draft {
  const img = item.image;
  return {
    mode: item.storagePath || !img ? "file" : "url",
    url: img && !item.storagePath ? img.url : "",
    alt: img?.alt ?? "",
    source: img?.source ?? "",
    photographer: img?.photographer ?? "",
    license: img?.license ?? "",
  };
}

function Editor({ item, onBack, onDirty, onSaved }: { item: Item; onBack: () => void; onDirty: (d: boolean) => void; onSaved: () => void }) {
  const saved = useMemo(() => initialDraft(item), [item]);
  const [draft, setDraft] = useState<Draft>(saved);
  const [file, setFile] = useState<File | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "error"; message?: string }>({ kind: "idle" });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }, [blobUrl]);

  const urlChanged = draft.mode === "url" && draft.url.trim() !== saved.url && draft.url.trim() !== "";
  const textChanged = (["alt", "source", "photographer", "license"] as const).some((k) => draft[k].trim() !== saved[k]);
  const dirty = Boolean(file) || urlChanged || textChanged;
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);

  const hasImage = Boolean(file) || (draft.mode === "url" && draft.url.trim() !== "") || Boolean(item.image);
  const previewUrl = file ? blobUrl : draft.mode === "url" && draft.url.trim() ? draft.url.trim() : (item.image?.url ?? null);
  const preview = previewUrl ? { url: previewUrl, alt: draft.alt } : null;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setStatus({ kind: "idle" });
  }

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(f.type)) return setStatus({ kind: "error", message: "Only JPEG, PNG or WebP images are allowed." });
    if (f.size > MAX_IMAGE_BYTES) return setStatus({ kind: "error", message: "The file is larger than 5 MB." });
    setFile(f);
    setBlobUrl(URL.createObjectURL(f));
    setDraft((d) => ({ ...d, mode: "file" }));
    setStatus({ kind: "idle" });
  }

  async function api(path: string, init: RequestInit) {
    const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json" } });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) window.location.href = "/admin/login";
    if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status}).`);
    return body;
  }

  async function save() {
    setStatus({ kind: "saving" });
    try {
      const meta = { alt: draft.alt, source: draft.source, photographer: draft.photographer, license: draft.license };
      let payload: Record<string, unknown>;
      if (file) {
        const { path, token } = await api(`/api/admin/destinations/${encodeURIComponent(item.id)}/upload-url`, {
          method: "POST",
          body: JSON.stringify({ contentType: file.type, size: file.size }),
        });
        const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
          auth: { persistSession: false },
        });
        const { error } = await supabase.storage.from(IMAGE_BUCKET).uploadToSignedUrl(path, token, file, { contentType: file.type });
        if (error) throw new Error(`Upload failed: ${error.message}`);
        payload = { kind: "upload", storagePath: path, ...meta };
      } else if (draft.mode === "url" && draft.url.trim()) {
        payload = { kind: "url", url: draft.url.trim(), ...meta };
      } else if (item.storagePath) {
        payload = { kind: "upload", storagePath: item.storagePath, ...meta };
      } else {
        throw new Error("Choose a photo or paste an image URL first.");
      }
      await api(`/api/admin/destinations/${encodeURIComponent(item.id)}/image`, { method: "PUT", body: JSON.stringify(payload) });
      setFile(null);
      onDirty(false);
      setStatus({ kind: "ok", message: "Saved. Visitors see it within about a minute." });
      onSaved();
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Save failed." });
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/admin/destinations/${encodeURIComponent(item.id)}/image`, { method: "DELETE" });
      setConfirmDelete(false);
      onDirty(false);
      onSaved();
    } catch (e) {
      setConfirmDelete(false);
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Delete failed." });
    } finally {
      setDeleting(false);
    }
  }

  const credit = creditLine({ photographer: draft.photographer, source: draft.source, license: draft.license });

  return (
    <div className="space-y-4 rounded-[20px] border border-line bg-navy-800 p-4">
      <div className="flex items-start gap-2">
        <button type="button" onClick={onBack} aria-label="Back to list" className="grid size-9 shrink-0 place-items-center rounded-full border border-line lg:hidden">
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-semibold">{item.name}</h2>
          <p className="truncate text-xs text-muted">{item.department} · <code>{item.id}</code></p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${dirty ? "bg-lime text-navy" : "bg-navy-950 text-muted"}`}>
          {dirty ? "Unsaved changes" : "Saved"}
        </span>
      </div>

      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Preview — as shown in the public card</p>
        <div className="space-y-2 rounded-[20px] border border-line bg-navy-950 p-3">
          <DestinationPhoto destinationId={item.id} name={item.name} override={preview} className="h-36 w-full" />
          {credit && <p className="text-[10px] leading-3 text-muted">{credit}</p>}
          <p className="text-sm font-semibold">{item.name}</p>
          <p className="line-clamp-2 text-xs text-steel">{item.description}</p>
          <div className="flex items-center gap-2 border-t border-line pt-2">
            <DestinationPhoto destinationId={item.id} name={item.name} override={preview} className="size-12 shrink-0" sizes="48px" />
            <span className="text-xs text-muted">Itinerary row</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full border border-line p-0.5 text-xs font-semibold" role="tablist">
        <button role="tab" aria-selected={draft.mode === "file"} onClick={() => set("mode", "file")} className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full ${draft.mode === "file" ? "bg-lime text-navy" : "text-steel"}`}>
          <Upload className="size-3.5" /> Upload
        </button>
        <button role="tab" aria-selected={draft.mode === "url"} onClick={() => set("mode", "url")} className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full ${draft.mode === "url" ? "bg-lime text-navy" : "text-steel"}`}>
          <Link2 className="size-3.5" /> Image URL
        </button>
      </div>

      {draft.mode === "file" ? (
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-line p-4 text-center text-xs text-steel hover:border-lime">
          <Upload className="size-5 text-lime" />
          {file ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)` : "Choose a JPEG, PNG or WebP (max 5 MB)"}
          <input type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
        </label>
      ) : (
        <label className="block text-xs font-medium text-steel">
          HTTPS image URL (Wikimedia Commons, Unsplash, or an approved host)
          <input type="url" inputMode="url" value={draft.url} onChange={(e) => { setFile(null); set("url", e.target.value); }} placeholder="https://upload.wikimedia.org/…" className={`${input} mt-1`} />
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-steel sm:col-span-2">
          Alt text (describe the photo)
          <input value={draft.alt} maxLength={300} onChange={(e) => set("alt", e.target.value)} className={`${input} mt-1`} />
        </label>
        <label className="block text-xs font-medium text-steel">
          Photographer
          <input value={draft.photographer} maxLength={200} onChange={(e) => set("photographer", e.target.value)} className={`${input} mt-1`} />
        </label>
        <label className="block text-xs font-medium text-steel">
          Source
          <input value={draft.source} maxLength={300} onChange={(e) => set("source", e.target.value)} placeholder="Wikimedia Commons" className={`${input} mt-1`} />
        </label>
        <label className="block text-xs font-medium text-steel sm:col-span-2">
          License / usage
          <input value={draft.license} maxLength={200} onChange={(e) => set("license", e.target.value)} placeholder="CC BY-SA 4.0" className={`${input} mt-1`} />
        </label>
      </div>

      <div aria-live="polite" className="min-h-5 text-sm">
        {status.kind === "error" && <p role="alert" className="text-danger">{status.message}</p>}
        {status.kind === "ok" && <p className="flex items-center gap-1 text-lime"><Check className="size-4" /> {status.message}</p>}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || !hasImage || status.kind === "saving"}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-lime text-sm font-semibold text-navy disabled:opacity-40"
        >
          {status.kind === "saving" && <Loader2 className="size-4 animate-spin" />}
          {status.kind === "saving" ? "Saving…" : "Save"}
        </button>
        {item.image && (
          <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Remove photo" className="grid size-11 place-items-center rounded-full border border-line text-steel hover:border-danger hover:text-danger">
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      {confirmDelete && (
        <Dialog
          title="Remove this photo?"
          body={deleting ? "Removing…" : `${item.name} will show the placeholder again. Uploaded files are deleted.`}
          confirmLabel="Remove photo"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
