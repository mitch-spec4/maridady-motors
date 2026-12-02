import type { Metadata } from "next";
import { getDeliveryMode, getEmailConfig, getSenderConfig } from "@/lib/forms/config";
import { loadEmailSettings, settingsPossible } from "@/lib/email-settings";
import { AdminFrame, Banner, btnClass, fieldClass, ghostBtn } from "../AdminFrame";
import { clearEmailAction, saveEmailAction, testEmailAction } from "./actions";

export const metadata: Metadata = { title: "Email setup" };

export default function EmailPage({ searchParams }: PageProps<"/admin/email">) {
  return (
    <AdminFrame perm="staff" active="email" eyebrow="Settings" title="Email setup">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

const steps = [
  ["Create a Resend account", "Go to resend.com and sign up (the free plan is enough to start)."],
  ["Add and verify the sending domain", "In Resend open Domains, then Add Domain, and enter the domain the emails should come from (for the dealership, one it owns, such as maridadymotors.com). Resend shows a few DNS records: add them where that domain's DNS is managed, then click Verify. Whoever controls the domain must do this step."],
  ["Create an API key", "In Resend open API Keys, then Create API Key, with Sending access. Copy it straight away: it is shown once and starts with re_."],
  ["Enter the details below and save", "Paste the key, then the From address (an address on the verified domain, for example Maridady Motors <noreply@yourdomain.com>) and the inboxes that should receive enquiries."],
  ["Send a test email", "Use the test box. For a first try before a domain is verified, Resend lets you send from onboarding@resend.dev to the address you signed up with."],
  ["Go live (only once the dealership has approved)", "Until then enquiries stay in this inbox and visitors are told they were not sent to Maridady. To send them to the dealership, set FORMS_DELIVERY to live in Vercel (Settings, Environment Variables) and redeploy."],
];

async function Content({ searchParams }: { searchParams: PageProps<"/admin/email">["searchParams"] }) {
  const sp = await searchParams;
  const [saved, sender, enquiries] = await Promise.all([loadEmailSettings(), getSenderConfig(), getEmailConfig()]);
  const fromEnv = Boolean(process.env.RESEND_API_KEY && process.env.FORMS_FROM_EMAIL);
  const mode = getDeliveryMode();
  const rows: [string, string][] = [
    ["Sending", sender ? `On (${fromEnv ? "set in Vercel" : "saved here"})` : "Off: no provider set up yet"],
    ["Emails come from", sender?.from ?? "Not set"],
    ["Enquiries are emailed to", enquiries ? enquiries.to.join(", ") : "Nobody yet"],
    ["Enquiry delivery", mode === "live" ? "Live: visitors are told their enquiry was sent to Maridady" : "Demo: enquiries stay in the inbox and visitors are told they were not sent to Maridady"],
  ];
  return (
    <div className="max-w-3xl space-y-10">
      {typeof sp.saved === "string" && <Banner>{sp.saved}</Banner>}
      {typeof sp.error === "string" && <Banner tone="bad">{sp.error}</Banner>}

      <dl className="divide-y divide-white/10 rounded-[1.25rem] border border-white/10 bg-charcoal text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-3 p-4">
            <dt className="text-mist">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="font-display text-3xl">How to set it up</h2>
        <ol className="mt-5 space-y-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-white/25 text-sm font-semibold">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-silver">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="font-display text-3xl">Your details</h2>
        {fromEnv && <p className="mt-3 text-sm text-amber-200">Email is already set in Vercel, which takes priority over anything saved here. Remove RESEND_API_KEY and FORMS_FROM_EMAIL there to manage it from this page.</p>}
        {!settingsPossible() && <p className="mt-3 text-sm text-amber-200">Saving here needs SESSION_SECRET (32+ characters) in Vercel. You can set the variables in Vercel instead (see docs/OPERATIONS.md).</p>}
        <form action={saveEmailAction} className="mt-5 grid gap-4 rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
          <label className="text-xs font-semibold text-silver">
            Resend API key
            <input name="apiKey" type="password" autoComplete="off" placeholder={saved ? "Saved. Leave blank to keep it" : "re_…"} className={`${fieldClass} mt-2`} />
          </label>
          <label className="text-xs font-semibold text-silver">
            From address
            <input name="from" defaultValue={saved?.from ?? process.env.FORMS_FROM_EMAIL ?? ""} placeholder="Maridady Motors <noreply@yourdomain.com>" className={`${fieldClass} mt-2`} />
          </label>
          <label className="text-xs font-semibold text-silver">
            Send enquiries to (comma-separated)
            <input name="to" defaultValue={saved?.to.join(", ") ?? process.env.FORMS_TO_EMAIL ?? ""} placeholder="sales@yourdomain.com, csd@yourdomain.com" className={`${fieldClass} mt-2`} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button className={btnClass}>Save</button>
          </div>
        </form>
        {saved && (
          <form action={clearEmailAction} className="mt-3">
            <details>
              <summary className="cursor-pointer list-none text-xs text-mist hover:text-white">Remove saved settings…</summary>
              <button className="mt-2 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Remove the saved key and addresses</button>
            </details>
          </form>
        )}
      </section>

      <section>
        <h2 className="font-display text-3xl">Send a test email</h2>
        <form action={testEmailAction} className="mt-5 flex flex-wrap gap-3">
          <input name="to" type="email" required placeholder="you@example.com" aria-label="Send the test to" className={`${fieldClass} max-w-xs`} />
          <button className={ghostBtn}>Send test</button>
        </form>
      </section>
    </div>
  );
}
