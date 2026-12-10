"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/format";
import { loginAction, registerAction, type AuthState } from "./actions";
import { ErrorToast } from "@/components/ui/ErrorToast";
import { DocumentField } from "@/components/forms/DocumentField";
import { countries, dealerKinds } from "@/lib/forms/definitions";

const input =
  "h-12 w-full rounded-md border border-white/10 bg-ink px-4 text-sm text-white placeholder:text-mist focus:border-white/50 focus:outline-none aria-[invalid=true]:border-red-400";

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-semibold text-silver">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

const a11y = (id: string, error?: string) => ({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined });

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-orange px-6 py-4 text-sm font-semibold text-[#fff] transition-colors hover:bg-brand-orange-light disabled:opacity-70"
    >
      {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function AuthForms({ initialTab = "login" }: { initialTab?: "login" | "register" }) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  return (
    <div className="mx-auto max-w-lg">
      <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-md border border-white/15 p-1">
        {(["login", "register"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => setTab(t)}
            className={cn("rounded py-3 text-sm font-semibold transition-colors", tab === t ? "bg-white text-ink" : "text-silver hover:text-white")}
          >
            {t === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <div id="panel-login" role="tabpanel" hidden={tab !== "login"} className="mt-8">
        <LoginForm />
      </div>
      <div id="panel-register" role="tabpanel" hidden={tab !== "register"} className="mt-8">
        <RegisterForm />
      </div>
    </div>
  );
}

function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-5">
      {state.error && (
        <ErrorToast message={state.error} />
      )}
      <Field id="login-email" label="Email address">
        <input {...a11y("login-email")} name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} className={input} />
      </Field>
      <Field id="login-password" label="Password">
        <input {...a11y("login-password")} name="password" type="password" autoComplete="current-password" required className={input} />
      </Field>
      <Submit pending={pending}>Sign in</Submit>
      <p className="text-center text-xs text-mist">
        <Link href="/account/forgot" className="underline underline-offset-4 hover:text-white">
          Forgotten your password?
        </Link>
      </p>
    </form>
  );
}

function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, {});
  const [type, setType] = useState(state.values?.type ?? "seller");
  const e = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && (
        <ErrorToast message={state.error} />
      )}
      <fieldset>
        <legend className="mb-2 text-xs font-semibold text-silver">I am a</legend>
        <div className="grid grid-cols-3 gap-3">
          {[
            ["buyer", "Buyer"],
            ["seller", "Private seller"],
            ["dealer", "Dealer (needs approval)"],
          ].map(([value, text]) => (
            <label key={value} className={cn("cursor-pointer rounded-md border px-4 py-3 text-center text-sm font-semibold transition-colors", type === value ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40")}>
              <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
        {e.type && <p className="mt-1.5 text-xs text-red-300">{e.type}</p>}
      </fieldset>
      <Field id="reg-name" label="Full name" error={e.name}>
        <input {...a11y("reg-name", e.name)} name="name" autoComplete="name" required defaultValue={v.name} className={input} />
      </Field>
      {type === "dealer" && (
        <p className="-mt-2 text-xs text-mist">You start as a private seller. Once our team approves your dealer application, your listings show your business name and phone number.</p>
      )}
      {type === "dealer" && (
        <>
          <Field id="reg-company" label="Dealer name" error={e.company}>
            <input {...a11y("reg-company", e.company)} name="company" autoComplete="organization" defaultValue={v.company} className={input} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="reg-kind" label="Dealer type (optional)" error={e.dealerKind}>
              <select {...a11y("reg-kind", e.dealerKind)} name="dealerKind" defaultValue={v.dealerKind ?? ""} className={cn(input, "appearance-none")}>
                <option value="">Select…</option>
                {dealerKinds.map((k) => <option key={k}>{k}</option>)}
              </select>
            </Field>
            <Field id="reg-country" label="Country (optional)" error={e.country}>
              <select {...a11y("reg-country", e.country)} name="country" defaultValue={v.country ?? "Kenya"} className={cn(input, "appearance-none")}>
                <option value="">Select…</option>
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          <Field id="reg-comment" label="Comment (optional)" error={e.comment}>
            <textarea {...a11y("reg-comment", e.comment)} name="comment" rows={3} maxLength={500} defaultValue={v.comment} className={cn(input, "h-auto py-3")} />
          </Field>
        </>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="reg-email" label="Email address" error={e.email}>
          <input {...a11y("reg-email", e.email)} name="email" type="email" autoComplete="email" required defaultValue={v.email} className={input} />
        </Field>
        <Field id="reg-phone" label="Phone number" error={e.phone}>
          <input {...a11y("reg-phone", e.phone)} name="phone" type="tel" autoComplete="tel" placeholder="07XX XXX XXX" required defaultValue={v.phone} className={input} />
        </Field>
      </div>
      {type === "seller" && (
        <fieldset className="space-y-5 rounded-md border border-white/10 p-4">
          <legend className="px-1 text-xs font-semibold text-silver">Seller verification (optional, speeds up approval of your listings)</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="reg-ref-name" label="Referee name" error={e.refereeName}>
              <input {...a11y("reg-ref-name", e.refereeName)} name="refereeName" defaultValue={v.refereeName} className={input} />
            </Field>
            <Field id="reg-ref-phone" label="Referee phone" error={e.refereePhone}>
              <input {...a11y("reg-ref-phone", e.refereePhone)} name="refereePhone" type="tel" defaultValue={v.refereePhone} className={input} />
            </Field>
          </div>
          <Field id="reg-ref-email" label="Referee email" error={e.refereeEmail}>
            <input {...a11y("reg-ref-email", e.refereeEmail)} name="refereeEmail" type="email" defaultValue={v.refereeEmail} className={input} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <DocumentField name="idDoc" label="Government ID" />
            <DocumentField name="logbookDoc" label="Logbook" />
          </div>
          <p className="text-xs text-mist">Documents are stored privately: only Maridady staff can open them, and they are deleted automatically after the retention period.</p>
        </fieldset>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="reg-password" label="Password (10+ characters)" error={e.password}>
          <input {...a11y("reg-password", e.password)} name="password" type="password" autoComplete="new-password" required className={input} />
        </Field>
        <Field id="reg-confirm" label="Confirm password" error={e.confirm}>
          <input {...a11y("reg-confirm", e.confirm)} name="confirm" type="password" autoComplete="new-password" required className={input} />
        </Field>
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm text-silver">
          <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-white" />
          <span>
            I have read and accept the{" "}
            <Link href="/terms" className="underline underline-offset-4" target="_blank">
              terms of use
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-4" target="_blank">
              privacy notice
            </Link>
            .
          </span>
        </label>
        {e.terms && <p className="mt-1.5 text-xs text-red-300">{e.terms}</p>}
      </div>
      <Submit pending={pending}>Create account</Submit>
    </form>
  );
}
