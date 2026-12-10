"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { trackAction, type TrackState } from "./actions";
import { TrackView } from "./TrackView";

const field = "h-12 w-full rounded-md border border-white/10 bg-ink px-4 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none";

export function TrackForm({ initialRef, initialEmail }: { initialRef: string; initialEmail: string }) {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackAction, {});

  if (state.lead && state.email) {
    return (
      <div>
        {state.sent && (
          <p role="status" className="mb-6 rounded-md border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            Your message was added to this request.
          </p>
        )}
        <TrackView lead={state.lead} email={state.email} action={action} pending={pending} />
      </div>
    );
  }

  return (
    <form action={action} className="mx-auto max-w-md space-y-5">
      <div>
        <label htmlFor="track-ref" className="mb-2 block text-xs font-semibold text-silver">
          Reference
        </label>
        <input id="track-ref" name="ref" required defaultValue={state.ref ?? initialRef} placeholder="e.g. 3F9A1C07BD" maxLength={10} autoCapitalize="characters" className={field} />
      </div>
      <div>
        <label htmlFor="track-email" className="mb-2 block text-xs font-semibold text-silver">
          Email address used for the request
        </label>
        <input id="track-email" name="email" type="email" required defaultValue={state.email ?? initialEmail} autoComplete="email" className={field} />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-300">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-orange px-6 py-3.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light disabled:opacity-70">
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        Track request
      </button>
    </form>
  );
}
