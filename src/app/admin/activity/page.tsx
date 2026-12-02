import type { Metadata } from "next";
import { listAudit } from "@/lib/audit";
import { AdminFrame, Empty, btnClass, fieldClass } from "../AdminFrame";

export const metadata: Metadata = { title: "Activity log" };

export default function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  return (
    <AdminFrame perm="staff" active="activity" eyebrow="Audit trail" title="Activity log">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/activity">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 80) : "";
  const all = await listAudit(500);
  const rows = q ? all.filter((e) => `${e.actor} ${e.action} ${e.target} ${e.detail}`.toLowerCase().includes(q)) : all;
  return (
    <div>
      <p className="mb-5 max-w-2xl text-sm text-silver">Every sign-in and every change made in the back office is recorded here for a year: who did it, what changed and when (UTC).</p>
      <form className="mb-6 flex gap-3">
        <input name="q" defaultValue={q} placeholder="Filter by person, action or item" aria-label="Filter the log" className={`${fieldClass} max-w-sm`} />
        <button className={btnClass}>Filter</button>
      </form>
      {rows.length === 0 ? (
        <Empty>Nothing recorded yet.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[1.25rem] border border-white/10">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-charcoal text-xs text-mist">
              <tr>
                <th className="p-3 font-semibold">When (UTC)</th>
                <th className="p-3 font-semibold">Who</th>
                <th className="p-3 font-semibold">What</th>
                <th className="p-3 font-semibold">Item</th>
                <th className="p-3 font-semibold">Detail</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.at}-${i}`} className="border-t border-white/10 align-top">
                  <td className="whitespace-nowrap p-3 text-silver">{e.at.slice(0, 19).replace("T", " ")}</td>
                  <td className="p-3">{e.actor}</td>
                  <td className="p-3">{e.action}</td>
                  <td className="p-3 text-silver">{e.target}</td>
                  <td className="p-3 text-mist">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
