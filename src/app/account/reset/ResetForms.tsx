"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { requestResetAction, resetPasswordAction, type ResetState } from "./actions";

const input = "h-12 w-full rounded-xl border border-white/10 bg-ink px-4 text-sm text-white focus:border-white/50 focus:outline-none";
const button = "inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-4 text-sm font-semibold text-ink hover:bg-brand-orange-light disabled:opacity-70";

function Message({ state }: { state: ResetState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
        {state.error}
      </p>
    );
  return null;
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(requestResetAction, {});
  if (state.sent)
    return (
      <p role="status" className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
        If an account exists for that email, a reset link is on its way. It works for one hour.
      </p>
    );
  return (
    <form action={action} className="space-y-5">
      <Message state={state} />
      <div>
        <label htmlFor="forgot-email" className="mb-2 block text-xs font-semibold text-silver">
          Email address
        </label>
        <input id="forgot-email" name="email" type="email" required autoComplete="email" className={input} />
      </div>
      <button disabled={pending} className={button}>
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Send reset link
      </button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="space-y-5">
      <Message state={state} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="reset-password" className="mb-2 block text-xs font-semibold text-silver">
          New password (10+ characters)
        </label>
        <input id="reset-password" name="password" type="password" required autoComplete="new-password" className={input} />
      </div>
      <div>
        <label htmlFor="reset-confirm" className="mb-2 block text-xs font-semibold text-silver">
          Confirm new password
        </label>
        <input id="reset-confirm" name="confirm" type="password" required autoComplete="new-password" className={input} />
      </div>
      <button disabled={pending} className={button}>
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Change password
      </button>
    </form>
  );
}
