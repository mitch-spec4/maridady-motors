import { NextResponse, type NextRequest } from "next/server";
import { sameOrigin } from "@/lib/origin";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { getSenderConfig } from "@/lib/forms/config";
import { sendEmail } from "@/lib/email";
import { linkFor, newsletterEnabled, normalise, requestSubscription } from "@/lib/newsletter";
import { validateField } from "@/lib/forms/validate";
import { siteUrl } from "@/lib/site";

type Result = { ok: true; mode: "confirm" | "recorded" } | { ok: false; message: string };
const json = (body: Result, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ ok: false, message: "This request was not allowed." }, 403);
  if (!newsletterEnabled()) return json({ ok: false, message: "Newsletter sign-up is not available right now." }, 503);

  let body: { email?: unknown; website?: unknown; startedAt?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return json({ ok: false, message: "That could not be read." }, 400);
  }
  const mode = (await getSenderConfig()) ? "confirm" : "recorded";
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true, mode }); // honeypot
  if (typeof body.startedAt === "number" && Date.now() - body.startedAt < 1000) return json({ ok: false, message: "Please try again." }, 400);
  if (!rateLimit(`newsletter:${clientIp(req.headers)}`, 5, 10 * 60 * 1000).ok) return json({ ok: false, message: "Too many attempts. Please try again later." }, 429);

  const raw = typeof body.email === "string" ? body.email : "";
  const error = validateField({ name: "email", label: "Email address", type: "email", required: true }, raw);
  if (error) return json({ ok: false, message: error }, 422);

  const email = normalise(raw);
  try {
    const sub = await requestSubscription(email);
    // The answer is identical whether or not the address was already subscribed, so it cannot be probed.
    if (sub.status === "pending" && (await getSenderConfig())) {
      const link = linkFor(siteUrl, "confirm", email);
      await sendEmail({
        to: email,
        subject: "Confirm your subscription",
        text: `Please confirm that you would like to receive car news and offers by opening this link:\n\n${link}\n\nIf you did not ask for this, ignore this email and nothing will happen.`,
      });
    }
  } catch (err) {
    console.error("Newsletter signup failed", err instanceof Error ? err.message : "unknown");
    return json({ ok: false, message: "We could not save that. Please try again." }, 503);
  }
  return json({ ok: true, mode });
}
