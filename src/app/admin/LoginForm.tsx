"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAction, type LoginState } from "./actions";

const field = "h-12 w-full rounded-md border border-white/10 bg-ink px-4 text-sm text-white focus:border-white/50 focus:outline-none";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="mx-auto mt-10 max-w-sm space-y-5 text-left">
      <div>
        <label htmlFor="admin-email" className="mb-2 block text-xs font-semibold text-silver">
          Staff email <span className="font-normal text-mist">(leave empty for the owner password)</span>
        </label>
        <input id="admin-email" name="email" type="email" autoComplete="username" className={field} />
      </div>
      <div>
        <label htmlFor="admin-password" className="mb-2 block text-xs font-semibold text-silver">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "admin-password-error" : undefined}
          className={field}
        />
        {state.error && (
          <p id="admin-password-error" role="alert" className="mt-2 text-xs text-red-300">
            {state.error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-orange px-6 py-3.5 text-sm font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light disabled:opacity-70"
      >
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        Sign in
      </button>
    </form>
  );
}
