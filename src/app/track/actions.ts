"use server";

import { headers } from "next/headers";
import { currentUserId } from "@/lib/accounts/session";
import { audit } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { sanitize } from "@/lib/forms/validate";
import { event, getLead, saveLead, toPublic, type PublicLead } from "@/lib/leads";

export type TrackState = { lead?: PublicLead; email?: string; ref?: string; error?: string; sent?: boolean };

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");

/**
 * Looks a request up by reference + the email it was made with, and handles the customer's two replies:
 * answering a quote and sending a message. Possession of both the reference and the email is the proof.
 */
export async function trackAction(_prev: TrackState, fd: FormData): Promise<TrackState> {
  if (!rateLimit(`track:${clientIp(await headers())}`, 20, 15 * 60 * 1000).ok) return { error: "Too many lookups. Please wait a few minutes and try again." };
  const ref = str(fd, "ref").toUpperCase();
  const lead = await getLead(ref);
  const email = str(fd, "email").toLowerCase();
  if (!lead || !lead.email || lead.email !== email) {
    await new Promise((r) => setTimeout(r, 400));
    return { error: "We could not find a request with that reference and email address.", ref, email };
  }

  // Knowing both the reference and the email proves the request is yours: a signed-in member then keeps it in their account.
  const member = await currentUserId();
  if (member && !lead.ownerId) {
    lead.ownerId = member;
    await saveLead(lead);
  }

  const intent = str(fd, "intent");
  let sent = false;
  // A quote can only be answered while the request is still at the quoting stage, and a request cannot grow without limit.
  const open = ["new", "contacted", "quoted"].includes(lead.status);
  if ((intent === "accept" || intent === "decline") && lead.quote && !lead.quote.response && open) {
    const accepted = intent === "accept";
    lead.quote = { ...lead.quote, response: accepted ? "accepted" : "declined", respondedAt: new Date().toISOString() };
    lead.status = accepted ? "approved" : "lost";
    lead.followUp = new Date().toISOString().slice(0, 10);
    lead.timeline.push(event("Customer", "customer", accepted ? "Customer accepted the quote" : "Customer declined the quote", true));
    await saveLead(lead);
    await audit("Customer", accepted ? "Accepted quote" : "Declined quote", lead.id);
  } else if (intent === "reply") {
    const text = sanitize(str(fd, "text"), true).slice(0, 1000);
    if (text.length >= 2 && lead.timeline.filter((e) => e.kind === "customer").length < 30) {
      lead.timeline.push(event("Customer", "customer", text, true));
      lead.followUp = new Date().toISOString().slice(0, 10); // surfaces in the staff "follow-ups due" view
      await saveLead(lead);
      sent = true;
    }
  }
  return { lead: toPublic(lead), email, sent };
}
