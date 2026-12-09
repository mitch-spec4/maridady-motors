import { getAdmin } from "@/lib/admin/session";
import { getBytes } from "@/lib/storage";

const PATTERN = /^[a-f0-9]{32}\.(?:jpg|pdf)$/;

/** Private documents (IDs, logbooks, bills of lading): staff who handle requests or members only, never cached. */
export async function GET(_req: Request, ctx: RouteContext<"/admin/documents/[id]">) {
  const admin = await getAdmin();
  if (!admin || !admin.perms.some((p) => p === "leads" || p === "members")) return new Response("Not found", { status: 404 });
  const { id } = await ctx.params;
  const file = PATTERN.test(id) ? await getBytes(`documents/${id}`) : null;
  if (!file) return new Response("This document has been deleted or never existed.", { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${id.endsWith(".pdf") ? "attachment" : "inline"}; filename="${id}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
