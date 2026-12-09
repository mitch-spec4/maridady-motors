import { cacheLife, cacheTag } from "next/cache";
import { putJson, readAllJson } from "@/lib/storage";

/**
 * Visitor reviews. Nothing is ever pre-filled: a review is shown only after the site owner has approved it, and
 * with just the reviewer's first name and last initial. The email is kept privately for moderation.
 */
export type Review = { id: string; name: string; email: string; rating: number; about: string; text: string; status: "pending" | "approved"; createdAt: string; photos?: string[] };

export const putReview = (r: Review) => putJson(`reviews/${r.id}.json`, r, { overwrite: false });
export const saveReview = (r: Review) => putJson(`reviews/${r.id}.json`, r, { overwrite: true });
export const listReviews = async () => (await readAllJson<Review>("reviews/", 1000)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export async function getApprovedReviews(): Promise<Omit<Review, "email">[]> {
  "use cache";
  cacheTag("reviews");
  cacheLife("days");
  return (await listReviews()).filter((r) => r.status === "approved").map((r) => ({ id: r.id, name: r.name, rating: r.rating, about: r.about, text: r.text, status: r.status, createdAt: r.createdAt, photos: r.photos }));
}
