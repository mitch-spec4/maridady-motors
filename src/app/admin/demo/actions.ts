"use server";

import { updateTag } from "next/cache";
import { requirePerm } from "@/lib/admin/session";
import { audit } from "@/lib/audit";
import { loadDemo, removeDemo } from "@/lib/demo";

export type DemoState = { ok?: string; password?: string; emails?: string[]; error?: string };

export async function loadDemoAction(): Promise<DemoState> {
  const admin = await requirePerm("staff");
  try {
    const r = await loadDemo();
    await audit(admin, "Loaded demo content", `${r.accounts} accounts, ${r.vehicles} vehicles, ${r.enquiries} enquiries`);
    updateTag("stock");
    updateTag("dealers");
    return { ok: `Demo content ready: ${r.accounts} new accounts, ${r.vehicles} listings restored, ${r.enquiries} sample enquiries.`, password: r.password, emails: r.emails };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Demo content could not be loaded." };
  }
}

export async function removeDemoAction(_prev: DemoState, fd: FormData): Promise<DemoState> {
  const admin = await requirePerm("staff");
  if (fd.get("confirm") !== "REMOVE DEMO") return { error: "Type REMOVE DEMO to confirm." };
  try {
    const r = await removeDemo();
    await audit(admin, "Removed demo content", `${r.accounts} accounts, ${r.vehicles} vehicles, ${r.enquiries} enquiries`);
    updateTag("stock");
    updateTag("dealers");
    return { ok: `Removed ${r.vehicles} demo listings, ${r.accounts} demo accounts and ${r.enquiries} sample enquiries. Real stock, members and enquiries were not touched.` };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Demo content could not be removed." };
  }
}
