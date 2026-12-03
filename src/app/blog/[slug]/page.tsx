import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { formatDate } from "@/lib/format";
import { Notice } from "@/components/ui/Notice";
import { PostCard } from "@/components/blog/PostCard";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import { isLaunched } from "@/lib/forms/config";

export async function generateStaticParams() {
  return (await getAllPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { type: "article", images: [{ url: post.image }], publishedTime: post.date },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const posts = await getAllPosts();
  const related = posts.filter((p) => p.slug !== post.slug && p.category === post.category).concat(posts.filter((p) => p.slug !== post.slug && p.category !== post.category)).slice(0, 3);

  return (
    <article>
      <JsonLd data={articleLd(post)} />
      <JsonLd data={breadcrumbLd([["Home", "/"], ["Journal", "/blog"], [post.title, `/blog/${post.slug}`]])} />
      <header className="container-luxe pt-32 sm:pt-40">
        <Link href="/blog" className="inline-flex items-center gap-2 text-xs text-silver hover:text-white">
          <ArrowLeft aria-hidden className="size-3.5" /> All articles
        </Link>
        <div className="mx-auto mt-12 max-w-3xl text-center">
          <p className="eyebrow flex flex-wrap justify-center gap-x-3 text-mist">
            <span>{post.category}</span>
            <span aria-hidden>·</span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden>·</span>
            <span>{post.readMinutes} min read</span>
          </p>
          <h1 className="mt-6 font-display text-5xl leading-[1.03] tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {post.title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-silver">{post.excerpt}</p>
        </div>
        <div className="relative mt-14 aspect-[16/9] overflow-hidden rounded-[1.5rem] bg-carbon lg:aspect-[2/1]">
          <Image src={post.image} alt="" fill priority sizes="100vw" style={{ objectPosition: post.focus }} className="object-cover" />
        </div>
      </header>

      <div className="container-luxe py-16 sm:py-24">
        <div className="mx-auto max-w-2xl">
          <Notice title={`Published ${formatDate(post.date)}`}>
            {post.sourceUrl ? (
              <>
                This article is reproduced from the Maridady Motors blog. Regulations, rates and requirements may have changed since it was
                written—confirm current details with Maridady Motors or official sources such as KEBS, KRA and NTSA.{" "}
                <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
                  Read the original
                </a>
                .
              </>
            ) : (
              <>
                {isLaunched()
                  ? "Written by the Maridady Motors team. Rules and rates change, so confirm current details with official sources such as KEBS, KRA and NTSA."
                  : "Written by the team running this independent concept site, not by Maridady Motors. Confirm current details with Maridady Motors or official sources such as KEBS, KRA and NTSA."}
              </>
            )}
          </Notice>
          <div className="mt-12 space-y-6 text-lg leading-[1.8] text-silver">
            {post.body.map((b, i) => {
              switch (b.type) {
                case "h2":
                  return (
                    <h2 key={i} className="pt-6 font-display text-4xl leading-tight text-white">
                      {b.text}
                    </h2>
                  );
                case "list":
                  return (
                    <ul key={i} className="space-y-3 border-l border-white/15 pl-6">
                      {b.items.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  );
                case "link":
                  return (
                    <p key={i}>
                      <Link href={b.href} className="font-semibold text-white underline underline-offset-4 hover:text-silver">
                        {b.text} →
                      </Link>
                    </p>
                  );
                case "quote":
                  return (
                    <blockquote key={i} className="my-10 border-y border-white/10 py-8 text-center font-display text-3xl italic leading-snug text-white">
                      {b.text}
                    </blockquote>
                  );
                default:
                  return (
                    <p key={i}>{b.text}</p>
                  );
              }
            })}
          </div>
          <div className="mt-16 flex flex-wrap gap-3 border-t border-white/10 pt-10">
            <ButtonLink href="/vehicles">Browse vehicles</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Talk to the team
            </ButtonLink>
          </div>
        </div>
      </div>

      <section className="border-t hairline bg-charcoal py-20 sm:py-24" aria-labelledby="related-heading">
        <div className="container-luxe">
          <h2 id="related-heading" className="font-display text-4xl">
            Continue reading
          </h2>
          <ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.slug}>
                <PostCard post={p} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
