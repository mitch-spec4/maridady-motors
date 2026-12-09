"use server";

import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { getStaff } from "@/lib/admin/staff";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { deleteEnquiry, isValidPathname, listEnquiries } from "@/lib/forms/store";
import { getDeliveryMode } from "@/lib/forms/config";
import { event, getLead, leadFromEnquiry, leadStatuses, saveLead, deleteLead, statusLabel, type Lead, type LeadStatus } from "@/lib/leads";
import { notify } from "@/lib/notify";
import { siteUrl } from "@/lib/site";
import { remove } from "@/lib/storage";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string).trim() : "");
const back = (id: string): never => redirect(/^[0-9A-F]{10}$/.test(id) ? `/admin?open=${id}` : "/admin");

/** The stored CRM record, or one built from the original enquiry for submissions that pre-date the CRM. */
async function load(id: string): Promise<Lead | null> {
  const lead = await getLead(id);
  if (lead) return lead;
  const e = (await listEnquiries(1000)).find((x) => x.id === id);
  return e ? leadFromEnquiry(e, e.photos) : null;
}

/** Tells the customer: in-app (if they have an account) and by email when sending is configured. */
async function tellCustomer(lead: Lead, subject: string, text: string) {
  await notify(lead.ownerId, `${subject} (${lead.id})`, `/track?ref=${lead.id}`);
  if (!lead.email) return;
  const demo = getDeliveryMode() === "demo";
  await sendEmail({
    to: lead.email,
    subject: `${subject} — reference ${lead.id}`,
    text: `${text}\n\nSee the full status of request ${lead.id}: ${siteUrl}/track?ref=${lead.id}\n${demo ? "\nThis message was sent from an independent concept website, not by Maridady Motors." : ""}`,
  });
}

export async function leadAction(fd: FormData) {
  const admin = await requirePerm("leads");
  const id = str(fd, "id");
  const lead = await load(id);
  if (!lead) return back(id);
  const by = admin.id === "owner" ? "Owner" : admin.name;
  const intent = str(fd, "intent");
  const text = str(fd, "text").slice(0, 2000);

  if (intent === "update") {
    const status = str(fd, "status") as LeadStatus;
    if (leadStatuses.includes(status) && status !== lead.status) {
      lead.timeline.push(event(by, "status", `Status changed to ${statusLabel[status]}`, true));
      lead.status = status;
      await tellCustomer(lead, `Your request is now: ${statusLabel[status]}`, `The status of your request is now "${statusLabel[status]}".`);
    }
    const assignee = str(fd, "assignee");
    if (assignee !== (lead.assignee ?? "")) {
      const s = assignee && assignee !== "owner" ? await getStaff(assignee) : null;
      lead.assignee = assignee ? (s?.id ?? "owner") : undefined;
      lead.assigneeName = assignee ? (s?.name ?? "Owner") : undefined;
      lead.timeline.push(event(by, "assign", assignee ? `Assigned to ${lead.assigneeName}` : "Unassigned"));
    }
    const followUp = /^\d{4}-\d{2}-\d{2}$/.test(str(fd, "followUp")) ? str(fd, "followUp") : undefined;
    if (followUp !== lead.followUp) {
      lead.followUp = followUp;
      lead.timeline.push(event(by, "note", followUp ? `Follow-up set for ${followUp}` : "Follow-up cleared"));
    }
    await audit(admin, "Updated lead", lead.id, `${lead.status}`);
  } else if (intent === "note" && text) {
    lead.timeline.push(event(by, "note", text));
    await audit(admin, "Added internal note", lead.id);
  } else if (intent === "message" && text) {
    lead.timeline.push(event(by, "message", text, true));
    if (lead.status === "new") lead.status = "contacted";
    await tellCustomer(lead, "A message about your request", text);
    await audit(admin, "Messaged customer", lead.id);
  } else if (intent === "quote") {
    const amount = Number(str(fd, "amount").replace(/[,\s]/g, ""));
    if (Number.isInteger(amount) && amount >= 1000 && amount <= 1_000_000_000) {
      lead.quote = { amount, terms: text, at: new Date().toISOString() };
      lead.status = "quoted";
      lead.timeline.push(event(by, "quote", `Quote sent: KES ${amount.toLocaleString("en-KE")}${text ? ` — ${text}` : ""}`, true));
      await tellCustomer(lead, "A quote for your request", `We have prepared a quote of KES ${amount.toLocaleString("en-KE")}.${text ? `\n\n${text}` : ""}`);
      await audit(admin, "Sent quote", lead.id, `KES ${amount}`);
    }
  }
  await saveLead(lead);
  back(id);
}

export async function deleteLeadAction(fd: FormData) {
  const admin = await requirePerm("leads");
  const id = str(fd, "id");
  const pathname = str(fd, "pathname");
  const lead = await getLead(id);
  // Requests from before the CRM have no lead record, so their photos are listed on the enquiry itself.
  const photos = lead?.photos ?? (isValidPathname(pathname) ? (await listEnquiries(1000)).find((e) => e.pathname === pathname)?.photos : undefined) ?? [];
  for (const p of photos) await remove(p.replace(/^\/media\//, "")).catch(() => undefined);
  for (const d of lead?.documents ?? []) await remove(`documents/${d.id}`).catch(() => undefined);
  if (isValidPathname(pathname)) await deleteEnquiry(pathname);
  await deleteLead(id);
  await audit(admin, "Deleted lead", id);
  redirect("/admin");
}
