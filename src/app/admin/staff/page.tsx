import type { Metadata } from "next";
import { roleKeys, roles } from "@/lib/admin/roles";
import { listStaff } from "@/lib/admin/staff";
import { formatDate } from "@/lib/format";
import { AdminFrame, Banner, Empty, btnClass, fieldClass } from "../AdminFrame";
import { createStaffAction, deleteStaffAction, updateStaffAction } from "./actions";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage({ searchParams }: PageProps<"/admin/staff">) {
  return (
    <AdminFrame perm="staff" active="staff" eyebrow="Access control" title="Staff accounts">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/staff">["searchParams"] }) {
  const [sp, staff] = await Promise.all([searchParams, listStaff()]);
  return (
    <div>
      {typeof sp.saved === "string" && <Banner>{sp.saved}</Banner>}
      {typeof sp.error === "string" && <Banner tone="bad">{sp.error}</Banner>}

      <div className="mb-10 grid gap-3 text-sm text-silver sm:grid-cols-2 lg:grid-cols-4">
        {roleKeys.map((r) => (
          <p key={r} className="rounded-xl border border-white/10 p-4">
            <strong className="block text-white">{roles[r].label}</strong>
            Can open: {roles[r].perms.join(", ")}
          </p>
        ))}
      </div>

      <form action={createStaffAction} className="grid gap-3 rounded-[1.25rem] border border-white/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-5">
        <input name="name" required placeholder="Full name" aria-label="Full name" className={fieldClass} />
        <input name="email" type="email" required placeholder="Email" aria-label="Email" autoComplete="off" className={fieldClass} />
        <select name="role" aria-label="Role" className={fieldClass} defaultValue="sales">
          {roleKeys.map((r) => (
            <option key={r} value={r}>
              {roles[r].label}
            </option>
          ))}
        </select>
        <input name="password" type="text" required minLength={10} placeholder="Initial password (10+ characters)" aria-label="Initial password" autoComplete="off" className={fieldClass} />
        <button className={btnClass}>Add staff member</button>
      </form>

      {staff.length === 0 ? (
        <div className="mt-8">
          <Empty>No staff accounts yet. The owner password always works.</Empty>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {staff.map((s) => (
            <li key={s.id} className="rounded-[1.25rem] border border-white/10 bg-charcoal p-5">
              <form action={updateStaffAction} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={s.id} />
                <div className="mr-auto min-w-48">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-silver">{s.email}</p>
                  <p className="text-xs text-mist">Added {formatDate(s.createdAt)}</p>
                </div>
                <select name="role" aria-label={`Role for ${s.name}`} defaultValue={s.role} className={`${fieldClass} !w-44`}>
                  {roleKeys.map((r) => (
                    <option key={r} value={r}>
                      {roles[r].label}
                    </option>
                  ))}
                </select>
                <input name="password" type="text" placeholder="New password (optional)" aria-label={`New password for ${s.name}`} autoComplete="off" className={`${fieldClass} !w-56`} />
                <label className="flex items-center gap-2 text-sm text-silver">
                  <input type="checkbox" name="active" defaultChecked={s.active} className="size-4 accent-white" /> Active
                </label>
                <button className={btnClass}>Save</button>
              </form>
              <form action={deleteStaffAction} className="mt-3">
                <input type="hidden" name="id" value={s.id} />
                <details>
                  <summary className="cursor-pointer list-none text-xs text-mist hover:text-white">Delete…</summary>
                  <button className="mt-2 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10">Delete this account</button>
                </details>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
