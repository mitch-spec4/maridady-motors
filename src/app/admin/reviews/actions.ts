"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { listReviews, saveReview } from "@/lib/reviews";
import { getBytes, putBytes, remove } from "@/lib/storage";

/** Photos sent with a review are kept only for the retention period, so approving copies them to permanent storage. */
async function keepPhotos(photos: string[] = []) {
  const kept: string[] = [];
  for (const url of photos) {
    const from = url.replace(/^\/media\//, "");
    const file = await getBytes(from).catch(() => null);
    if (!file) continue;
    const to = from.replace("uploads/requests/", "uploads/reviews/");
    await putBytes(to, new Uint8Array(await new Response(file.body).arrayBuffer()), file.contentType).catch(() => undefined);
    kept.push(`/media/${to}`);
  }
  return kept;
}

const idOf = (fd: FormData) => (typeof fd.get("id") === "string" ? (fd.get("id") as string) : "");

export async function approveReviewAction(fd: FormData) {
  const admin = await requirePerm("content");
  const r = (await listReviews()).find((x) => x.id === idOf(fd));
  if (r && r.status === "pending") {
    const photos = await keepPhotos(r.photos);
    await saveReview({ ...r, status: "approved", photos: photos.length ? photos : undefined });
    await audit(admin, "Approved review", r.id, r.name);
    updateTag("reviews");
  }
  redirect("/admin/reviews");
}

export async function deleteReviewAction(fd: FormData) {
  const admin = await requirePerm("content");
  const id = idOf(fd);
  if (/^[0-9A-F]{10}$/.test(id)) {
    const r = (await listReviews()).find((x) => x.id === id);
    for (const p of r?.photos ?? []) await remove(p.replace(/^\/media\//, "")).catch(() => undefined);
    await remove(`reviews/${id}.json`);
    await audit(admin, "Deleted review", id);
    updateTag("reviews");
  }
  redirect("/admin/reviews");
}
