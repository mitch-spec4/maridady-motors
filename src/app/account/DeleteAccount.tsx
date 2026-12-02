"use client";

import { useActionState } from "react";
import { deleteAccountAction, type AuthState } from "./actions";

export function DeleteAccount() {
  const [state, action, pending] = useActionState<AuthState, FormData>(deleteAccountAction, {});
  return (
    <details className="mt-5">
      <summary className="cursor-pointer text-sm text-silver underline underline-offset-4 hover:text-white">Delete my account…</summary>
      <form action={action} className="mt-4 max-w-sm space-y-3">
        <label htmlFor="del-password" className="block text-xs font-semibold text-silver">
          Confirm with your password
        </label>
        <input
          id="del-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={state.error ? true : undefined}
          className="h-12 w-full rounded-xl border border-white/10 bg-ink px-4 text-sm text-white focus:border-white/50 focus:outline-none"
        />
        {state.error && (
          <p role="alert" className="text-xs text-red-300">
            {state.error}
          </p>
        )}
        <button
          disabled={pending}
          className="rounded-full border border-red-400/50 px-5 py-3 text-sm font-semibold text-red-200 hover:bg-red-500/10 disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Permanently delete my account and listings"}
        </button>
      </form>
    </details>
  );
}
