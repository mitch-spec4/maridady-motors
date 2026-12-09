import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sameOrigin } from "@/lib/origin";
import { getRetentionDays } from "@/lib/forms/config";
import { clientIp, rateLimit } from "@/lib/forms/ratelimit";
import { putBytes } from "@/lib/storage";

/** Under the host's 4.5 MB request limit. Photos are resized in the browser first; PDFs are sent as they are. */
const MAX_BYTES = 4 * 1024 * 1024;

const TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "application/pdf": { ext: "pdf", magic: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
};

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Stores an identity document, logbook or bill of lading. These are never served publicly: only signed-in staff can
 * open them, through /admin/documents/<id>. Documents attached to forms are deleted with the retention period.
 */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "This request was not allowed." }, 403);
  if (!rateLimit(`document:${clientIp(req.headers)}`, 10, 10 * 60 * 1000).ok) return json({ error: "Too many uploads. Please wait a few minutes." }, 429);

  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  const spec = TYPES[type];
  if (!spec) return json({ error: "Please upload a photo or a PDF." }, 415);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return json({ error: "That file is empty." }, 400);
  if (bytes.length > MAX_BYTES) return json({ error: "That file is too large (4 MB at most)." }, 413);
  if (!spec.magic(bytes)) return json({ error: "That file is not a valid photo or PDF." }, 415);

  const id = `${randomBytes(16).toString("hex")}.${spec.ext}`;
  try {
    await putBytes(`documents/${id}`, bytes, type, getRetentionDays());
  } catch (err) {
    console.error("Document upload failed", err instanceof Error ? err.message : "unknown");
    return json({ error: "We could not save that file. Please try again." }, 503);
  }
  return json({ id });
}
