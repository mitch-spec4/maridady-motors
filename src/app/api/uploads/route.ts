import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/admin/session";
import { currentUserId } from "@/lib/accounts/session";
import { sameOrigin } from "@/lib/origin";
import { getRetentionDays } from "@/lib/forms/config";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { putBytes } from "@/lib/storage";

/** Photos are resized to ~1600px in the browser first, so 3 MB is generous and stays under the host's body limit. */
const MAX_BYTES = 3 * 1024 * 1024;

const TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": {
    ext: "webp",
    magic: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
};

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Stores one photograph in the private store and returns the address it is served from. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "This request was not allowed." }, 403);

  // Listing photos need a signed-in member or staff. Photos for a sale-on-behalf request may come from anyone, but only a few.
  const request = new URL(req.url).searchParams.get("scope") === "request";
  const key = request ? "requests" : (await getAdmin())?.perms.includes("stock") ? "maridady" : await currentUserId();
  if (!key) return json({ error: "Please sign in to upload photos." }, 401);

  const limit = rateLimit(`upload:${key}:${clientIp(req.headers)}`, request ? 10 : 60, 10 * 60 * 1000);
  if (!limit.ok) return json({ error: "Too many uploads. Please wait a few minutes." }, 429);

  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  const spec = TYPES[type];
  if (!spec) return json({ error: "Please upload a JPEG, PNG or WebP image." }, 415);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return json({ error: "That file is empty." }, 400);
  if (bytes.length > MAX_BYTES) return json({ error: "That photo is too large. Try a smaller one." }, 413);
  if (!spec.magic(bytes)) return json({ error: "That file is not a valid image." }, 415);

  const pathname = `uploads/${key}/${randomBytes(16).toString("hex")}.${spec.ext}`;
  try {
    await putBytes(pathname, bytes, type, request ? getRetentionDays() : undefined);
  } catch (err) {
    console.error("Upload failed", err instanceof Error ? err.message : "unknown");
    return json({ error: "We could not save that photo. Please try again." }, 503);
  }
  return json({ url: `/media/${pathname}` });
}
