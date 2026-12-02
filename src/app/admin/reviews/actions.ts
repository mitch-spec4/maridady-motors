"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { listReviews, saveReview } from "@/lib/reviews";
import { remove } from "@/lib/storage";

const idOf = (fd: FormData) => (typeof fd.get("id") === "string" ? (fd.get("id") as string) : "");

export async function approveReviewAction(fd: FormData) {
  const admin = await requirePerm("content");
  const r = (await listReviews()).find((x) => x.id === idOf(fd));
  if (r && r.status === "pending") {
    await saveReview({ ...r, status: "approved" });
    await audit(admin, "Approved review", r.id, r.name);
    updateTag("reviews");
  }
  redirect("/admin/reviews");
}

export async function deleteReviewAction(fd: FormData) {
  const admin = await requirePerm("content");
  const id = idOf(fd);
  if (/^[0-9A-F]{10}$/.test(id)) {
    await remove(`reviews/${id}.json`);
    await audit(admin, "Deleted review", id);
    updateTag("reviews");
  }
  redirect("/admin/reviews");
}
