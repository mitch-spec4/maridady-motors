"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { categories } from "@/data/posts";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { parseBody, type PostDoc } from "@/lib/blog";
import { sanitize } from "@/lib/forms/validate";
import { getJson, putJson, remove } from "@/lib/storage";

export type PostState = { errors?: Record<string, string>; message?: string; values?: Record<string, string>; nonce?: number };

const IMAGE = /^\/media\/uploads\/maridady\/[a-f0-9]{32}\.(?:jpg|png|webp)$/;
const SLUG = /^[a-z0-9][a-z0-9-]{2,100}$/;
const get = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 70);

/** Creates (slug = null) or edits a back-office article. */
export async function savePostAction(slug: string | null, _prev: PostState, fd: FormData): Promise<PostState> {
  const admin = await requirePerm("content");
  const values = Object.fromEntries(["title", "excerpt", "category", "date", "body", "image", "status"].map((k) => [k, get(fd, k)]));
  const errors: Record<string, string> = {};
  const title = sanitize(values.title, false);
  const excerpt = sanitize(values.excerpt, true);
  const body = sanitize(values.body, true);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(values.date) && !Number.isNaN(Date.parse(values.date)) ? values.date : "";
  if (title.length < 5 || title.length > 140) errors.title = "Use between 5 and 140 characters.";
  if (excerpt.length < 20 || excerpt.length > 300) errors.excerpt = "Use between 20 and 300 characters.";
  if (body.length < 50 || body.length > 30_000) errors.body = "Write at least a few sentences (up to 30,000 characters).";
  if (!(categories as readonly string[]).includes(values.category)) errors.category = "Choose a category.";
  if (!date) errors.date = "Choose a date.";
  if (!IMAGE.test(values.image)) errors.image = "Upload a cover photo.";
  if (Object.keys(errors).length) return { errors, values, nonce: Date.now() };

  const existing = slug && SLUG.test(slug) ? await getJson<PostDoc>(`posts/${slug}.json`) : null;
  if (slug && !existing) return { message: "That article could not be found." };
  const doc: PostDoc = {
    slug: existing?.slug ?? `${slugify(title)}-${randomBytes(2).toString("hex")}`,
    title,
    excerpt,
    category: values.category as PostDoc["category"],
    date,
    readMinutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
    image: values.image,
    body: parseBody(body),
    status: values.status === "published" ? "published" : "draft",
    updatedAt: new Date().toISOString(),
  };
  await putJson(`posts/${doc.slug}.json`, doc);
  if (existing && existing.image !== doc.image && IMAGE.test(existing.image)) await remove(existing.image.replace(/^\/media\//, "")).catch(() => undefined);
  await audit(admin, existing ? "Edited article" : "Created article", doc.title, doc.status);
  updateTag("posts");
  redirect(`/admin/blog?saved=${doc.status === "published" ? "Published." : "Saved as a draft."}`);
}

export async function deletePostAction(fd: FormData) {
  const admin = await requirePerm("content");
  const slug = get(fd, "slug");
  const post = SLUG.test(slug) ? await getJson<PostDoc>(`posts/${slug}.json`) : null;
  if (post) {
    await remove(`posts/${slug}.json`);
    if (IMAGE.test(post.image)) await remove(post.image.replace(/^\/media\//, "")).catch(() => undefined);
    await audit(admin, "Deleted article", post.title);
    updateTag("posts");
  }
  redirect("/admin/blog?saved=Article deleted.");
}
