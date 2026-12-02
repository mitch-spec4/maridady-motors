"use server";

import { redirect } from "next/navigation";
import { stopAlert, verifyStop } from "@/lib/alerts";

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

export async function stopAlertAction(fd: FormData) {
  const id = str(fd, "id");
  if (!verifyStop(id, str(fd, "t"))) redirect("/alerts/stop?invalid=1");
  await stopAlert(id);
  redirect("/alerts/stop?done=1");
}
