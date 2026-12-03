import type { Metadata } from "next";
import Image from "next/image";
import { getTeam, type TeamMember } from "@/lib/content";
import { AdminFrame } from "../../AdminFrame";
import { ContentTabs } from "../ContentTabs";
import { ItemControls, areaClass, inputClass, labelClass, saveClass } from "../ItemControls";
import { PhotoField } from "../PhotoField";
import { saveTeamMemberAction } from "../actions";

export const metadata: Metadata = { title: "Team · Site content" };

export default function TeamAdminPage({ searchParams }: PageProps<"/admin/content/team">) {
  return (
    <AdminFrame perm="content" active="content" eyebrow="Website" title="Site content">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

function MemberForm({ m, submit }: { m?: TeamMember; submit: string }) {
  return (
    <form action={saveTeamMemberAction} className="space-y-5">
      <input type="hidden" name="id" value={m?.id ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          Name
          <input name="name" required maxLength={80} defaultValue={m?.name} className={inputClass} />
        </label>
        <label className={labelClass}>
          Role
          <input name="role" required maxLength={120} defaultValue={m?.role} placeholder="e.g. Sales Executive" className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        Short biography
        <textarea name="bio" rows={3} maxLength={800} defaultValue={m?.bio} className={areaClass} />
      </label>
      <PhotoField name="photo" initial={m?.photo} label="Photo" optional round />
      <button className={saveClass}>{submit}</button>
    </form>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/content/team">["searchParams"] }) {
  const [sp, team] = await Promise.all([searchParams, getTeam()]);
  return (
    <>
      <ContentTabs active="team" sp={sp} />
      <p className="mb-6 max-w-3xl text-sm text-silver">Shown on the Our Team page in this order. The first person is shown large at the top; new people are added at the end. People without a photo show their initials.</p>
      <details className="mb-8 rounded-[1.25rem] border border-white/10 bg-charcoal p-6" open={team.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add a team member</summary>
        <div className="mt-6">
          <MemberForm submit="Add team member" />
        </div>
      </details>
      <ul className="space-y-3">
        {team.map((m, i) => (
          <li key={m.id} className="rounded-[1.25rem] border border-white/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                {m.photo ? (
                  <span className="relative block size-12 shrink-0 overflow-hidden rounded-full bg-carbon">
                    <Image src={m.photo} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                ) : (
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full border border-white/15 text-sm text-mist">
                    {m.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("")}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-xs text-mist">{m.role}</p>
                </div>
              </div>
              <ItemControls kind="team" id={m.id} name={m.name} first={i === 0} last={i === team.length - 1} />
            </div>
            <details className="mt-4" open={sp.open === m.id}>
              <summary className="cursor-pointer text-sm font-semibold text-silver hover:text-white">Edit</summary>
              <div className="mt-5">
                <MemberForm m={m} submit="Save" />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
