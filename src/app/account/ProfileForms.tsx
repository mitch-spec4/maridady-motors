"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { changePasswordAction, updateProfileAction, type ProfileState } from "./profile";

const input = "h-11 w-full rounded-md border border-white/10 bg-ink px-3 text-sm text-white focus:border-white/50 focus:outline-none aria-[invalid=true]:border-red-400";
const button = "inline-flex items-center gap-2 rounded-md bg-brand-orange px-5 py-2.5 text-sm font-semibold text-[#fff] hover:bg-brand-orange-light disabled:opacity-60";

function Result({ state }: { state: ProfileState }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm text-red-300">
        {state.error}
      </p>
    );
  return state.ok ? (
    <p role="status" className="text-sm text-emerald-200">
      {state.ok}
    </p>
  ) : null;
}

/** Edit your own contact details and, for dealers, the dealer name. */
export function ProfileForm({ name, phone, company, location }: { name: string; phone: string; company?: string; location?: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-semibold text-silver">
        Full name
        <input name="name" defaultValue={name} required autoComplete="name" className={`${input} mt-2`} />
      </label>
      <label className="text-xs font-semibold text-silver">
        Phone number
        <input name="phone" defaultValue={phone} required type="tel" autoComplete="tel" className={`${input} mt-2`} />
      </label>
      {company !== undefined && (
        <label className="text-xs font-semibold text-silver sm:col-span-2">
          Dealer name
          <input name="company" defaultValue={company} required autoComplete="organization" className={`${input} mt-2`} />
        </label>
      )}
      {company !== undefined && (
        <label className="text-xs font-semibold text-silver sm:col-span-2">
          Yard location (shown on your profile and listings)
          <input name="location" defaultValue={location} placeholder="e.g. Kiambu Road, Nairobi" maxLength={80} className={`${input} mt-2`} />
        </label>
      )}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className={button}>
          {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Save details
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <label className="text-xs font-semibold text-silver">
        Current password
        <input name="current" type="password" required autoComplete="current-password" className={`${input} mt-2`} />
      </label>
      <label className="text-xs font-semibold text-silver">
        New password (10+ characters)
        <input name="password" type="password" required autoComplete="new-password" className={`${input} mt-2`} />
      </label>
      <label className="text-xs font-semibold text-silver">
        Confirm new password
        <input name="confirm" type="password" required autoComplete="new-password" className={`${input} mt-2`} />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
        <button disabled={pending} className={button}>
          {pending && <Loader2 aria-hidden className="size-4 animate-spin" />} Change password
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}
