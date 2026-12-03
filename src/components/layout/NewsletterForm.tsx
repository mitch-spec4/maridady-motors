"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useFormsMode } from "@/components/forms/FormsConfig";

type State = { s: "idle" } | { s: "sending" } | { s: "done"; mode: "confirm" | "recorded" } | { s: "error"; message: string };

export function NewsletterForm() {
  const id = useId();
  const launched = useFormsMode() === "live";
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [state, setState] = useState<State>({ s: "idle" });
  const startedAt = useRef<number | undefined>(undefined);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state.s === "sending") return;
    setState({ s: "sending" });
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website: honeypot, startedAt: startedAt.current }),
      });
      const data = (await res.json().catch(() => null)) as { ok: boolean; mode?: "confirm" | "recorded"; message?: string } | null;
      if (data?.ok && data.mode) setState({ s: "done", mode: data.mode });
      else setState({ s: "error", message: data?.message ?? "Something went wrong. Please try again." });
    } catch {
      setState({ s: "error", message: "We could not reach the server. Please try again." });
    }
  }

  if (state.s === "done") {
    return (
      <p role="status" className="text-sm leading-relaxed text-silver">
        {state.mode === "confirm"
          ? "Almost done — check your inbox and open the confirmation link."
          : launched
            ? "Thanks — you are on the list."
            : "Thanks. This is a concept site: your address is saved to the site owner's private list and marked unconfirmed, because confirmation emails are not switched on yet."}
      </p>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="eyebrow text-mist">
        Car news &amp; offers
      </label>
      <div className="mt-4 flex gap-2">
        <input
          id={id}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-invalid={state.s === "error" ? true : undefined}
          aria-describedby={state.s === "error" ? `${id}-err` : undefined}
          className="h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-ink px-4 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none"
        />
        <button
          disabled={state.s === "sending"}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-orange px-5 text-xs font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-70"
        >
          {state.s === "sending" && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
          Subscribe
        </button>
      </div>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>
      {state.s === "error" && (
        <p id={`${id}-err`} role="alert" className="mt-2 text-xs text-red-300">
          {state.message}
        </p>
      )}
      <p className="mt-3 text-xs text-mist">Unsubscribe any time. See the privacy notice.</p>
    </form>
  );
}
