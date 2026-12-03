import type { Metadata } from "next";
import { getSettings } from "@/lib/content";
import { AdminFrame } from "../AdminFrame";
import { ContentTabs } from "./ContentTabs";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Site content" };

export default function ContentAdminPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <AdminFrame perm="content" active="content" eyebrow="Website" title="Site content">
      <Content searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/content">["searchParams"] }) {
  const [sp, settings] = await Promise.all([searchParams, getSettings()]);
  return (
    <>
      <ContentTabs active="contact" sp={sp} />
      <SettingsForm initial={settings} />
    </>
  );
}
