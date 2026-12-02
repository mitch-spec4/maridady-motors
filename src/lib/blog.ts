import { cacheLife, cacheTag } from "next/cache";
import { posts as articles, type Block, type Post } from "@/data/posts";
import { readAllJson } from "@/lib/storage";

/** An article written in the back office. The six reproduced maridadymotors.com articles stay as they are in data/posts. */
export type PostDoc = Post & { status: "draft" | "published"; updatedAt: string };

/** Reproduced articles first-class, plus published back-office articles, newest first. */
export async function getAllPosts(): Promise<Post[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  const written = (await readAllJson<PostDoc>("posts/", 500)).filter((p) => p.status === "published");
  return [...articles, ...written].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPostBySlug(slug: string): Promise<Post | undefined> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return (await getAllPosts()).find((p) => p.slug === slug);
}

/**
 * Plain-text article format used by the editor: blank line between paragraphs, "## " for a heading,
 * "- " for list items, "> " for a pull quote. Nothing is treated as HTML.
 */
export function parseBody(src: string): Block[] {
  const out: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) out.push({ type: "p", text: para.join(" ") });
    if (list.length) out.push({ type: "list", items: list });
    para = [];
    list = [];
  };
  for (const raw of src.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      out.push({ type: "h2", text: line.slice(3).trim() });
    } else if (line.startsWith("> ")) {
      flush();
      out.push({ type: "quote", text: line.slice(2).trim() });
    } else if (line.startsWith("- ")) {
      if (para.length) flush();
      list.push(line.slice(2).trim());
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return out;
}

export const bodyToText = (blocks: Block[]) =>
  blocks
    .map((b) => (b.type === "h2" ? `## ${b.text}` : b.type === "quote" ? `> ${b.text}` : b.type === "list" ? b.items.map((i) => `- ${i}`).join("\n") : b.type === "link" ? `${b.text} (${b.href})` : b.text))
    .join("\n\n");
