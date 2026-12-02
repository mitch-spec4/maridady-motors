import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bodyToText, type PostDoc } from "@/lib/blog";
import { getJson } from "@/lib/storage";
import { AdminFrame } from "../../AdminFrame";
import { PostForm } from "../PostForm";

export const metadata: Metadata = { title: "Edit article" };

export default function EditPostPage({ params }: PageProps<"/admin/blog/[slug]">) {
  return (
    <AdminFrame perm="content" active="blog" eyebrow="Content" title="Edit article">
      <Editor params={params} />
    </AdminFrame>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const p = /^[a-z0-9][a-z0-9-]{2,100}$/.test(slug) ? await getJson<PostDoc>(`posts/${slug}.json`) : null;
  if (!p) notFound();
  return <PostForm slug={p.slug} initial={{ title: p.title, excerpt: p.excerpt, category: p.category, date: p.date, body: bodyToText(p.body), image: p.image, status: p.status }} />;
}
