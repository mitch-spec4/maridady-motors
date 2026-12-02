"use server";

import { redirect } from "next/navigation";
import { confirmSubscription, normalise, unsubscribe, verifyToken } from "@/lib/newsletter";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

export async function confirmAction(fd: FormData) {
  const email = normalise(str(fd, "e"));
  if (!verifyToken("confirm", email, str(fd, "t"))) redirect("/newsletter/confirm?invalid=1");
  await confirmSubscription(email);
  redirect("/newsletter/confirm?done=1");
}

export async function unsubscribeAction(fd: FormData) {
  const email = normalise(str(fd, "e"));
  if (!verifyToken("unsubscribe", email, str(fd, "t"))) redirect("/newsletter/unsubscribe?invalid=1");
  await unsubscribe(email);
  redirect("/newsletter/unsubscribe?done=1");
}
