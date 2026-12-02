"use client";

import { useState } from "react";
import { categories, type Post } from "@/data/posts";
import { cn } from "@/lib/format";
import { PostCard } from "./PostCard";

export function BlogIndex({ posts }: { posts: Post[] }) {
  const [active, setActive] = useState<string>("All");
  const filtered = active === "All" ? posts : posts.filter((p) => p.category === active);
  const [lead, ...rest] = filtered;

  return (
    <>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {["All", ...categories].map((c) => {
          const count = c === "All" ? posts.length : posts.filter((p) => p.category === c).length;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active === c}
              onClick={() => setActive(c)}
              className={cn(
                "rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors",
                active === c ? "border-white bg-white text-ink" : "border-white/15 text-silver hover:border-white/40 hover:text-white",
              )}
            >
              {c} <span className={active === c ? "text-graphite" : "text-mist"}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-12">
          {lead && (
            <div className="border-b border-white/10 pb-16">
              <PostCard post={lead} large />
            </div>
          )}
          {rest.length > 0 && (
            <ul className="mt-16 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          )}
      </div>
    </>
  );
}
