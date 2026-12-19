"use client";

import { Loader2, Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const refused = useSearchParams().get("error");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-[20px] border border-line bg-navy-800 p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-lime">KAI Developer Mode</p>
        <h1 className="mt-1 font-display text-xl font-semibold text-pale">Sign in</h1>
        <p className="mt-1 text-sm text-steel">Owner access only. We email you a one-time sign-in link.</p>
      </div>
      {refused && <p role="alert" className="text-sm text-danger">That sign-in link was invalid, expired, or not for an authorized account.</p>}
      {state === "sent" ? (
        <p role="status" className="text-sm text-steel">
          If that address is authorized, a sign-in link is on its way. Open it in this same browser.
        </p>
      ) : (
        <>
          <label className="block text-sm font-medium text-steel">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-line bg-navy-950 px-3 text-pale outline-none focus:border-lime"
            />
          </label>
          {state === "error" && <p role="alert" className="text-sm text-danger">Could not send the link. Check the configuration and try again.</p>}
          <button
            type="submit"
            disabled={state === "sending"}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-lime text-sm font-semibold text-navy disabled:opacity-60"
          >
            {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
            Send sign-in link
          </button>
        </>
      )}
    </form>
  );
}
