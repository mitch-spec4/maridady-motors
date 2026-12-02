import type { Metadata } from "next";
import { AdminFrame } from "../../AdminFrame";
import { PostForm } from "../PostForm";

export const metadata: Metadata = { title: "New article" };

export default function NewPostPage() {
  return (
    <AdminFrame perm="content" active="blog" eyebrow="Content" title="New article">
      <PostForm slug={null} initial={{ title: "", excerpt: "", category: "Importation", date: "", body: "", image: "", status: "draft" }} />
    </AdminFrame>
  );
}
