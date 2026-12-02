import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/data/posts";
import { formatDate, cn } from "@/lib/format";

export function PostCard({ post, tone = "dark", large }: { post: Post; tone?: "dark" | "light"; large?: boolean }) {
  const light = tone === "light";
  return (
    <article className="group relative flex h-full flex-col">
      <div className={cn("relative overflow-hidden rounded-[1.25rem] bg-carbon", large ? "aspect-[2/1]" : "aspect-[4/3]")}>
        <Image
          src={post.image}
          alt=""
          fill
          sizes={large ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
          style={{ objectPosition: post.focus }}
          className="object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col pt-6">
        <p className={cn("eyebrow flex flex-wrap gap-x-3 gap-y-1", light ? "text-graphite" : "text-mist")}>
          <span>{post.category}</span>
          <span aria-hidden>·</span>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span aria-hidden>·</span>
          <span>{post.readMinutes} min read</span>
        </p>
        <h3 className={cn("mt-3 font-display leading-tight text-balance", large ? "text-4xl sm:text-5xl" : "text-[1.75rem]")}>
          <Link href={`/blog/${post.slug}`} className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-700 ease-luxe after:absolute after:inset-0 group-hover:bg-[length:100%_1px]">
            {post.title}
          </Link>
        </h3>
        <p className={cn("mt-3 text-sm leading-relaxed", light ? "text-graphite" : "text-mist")}>{post.excerpt}</p>
      </div>
    </article>
  );
}
