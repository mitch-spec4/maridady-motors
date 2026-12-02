import type { Metadata } from "next";
import { getAllPosts } from "@/lib/blog";
import { scenes } from "@/data/vehicles";
import { PageHero } from "@/components/ui/PageHero";
import { Notice } from "@/components/ui/Notice";
import { BlogIndex } from "@/components/blog/BlogIndex";

export const metadata: Metadata = {
  title: "Journal",
  description: "Articles from the Maridady Motors blog on car importation, bank asset finance and car care in Kenya.",
};

export default async function BlogPage() {
  const posts = await getAllPosts();
  return (
    <>
      <PageHero
        eyebrow="The journal"
        title={
          <>
            Automotive insight <em className="text-silver">for Kenyan drivers</em>
          </>
        }
        intro="Importation, bank asset finance and car care, from the Maridady Motors blog."
        image={scenes.harrier}
        imageAlt="Toyota RAV4 from the Maridady Motors Importers Club"
        crumbs={[{ label: "Home", href: "/" }, { label: "Journal" }]}
      />
      <section className="py-16 sm:py-24">
        <div className="container-luxe">
          <Notice title="From the Maridady Motors blog" className="mb-14">
            Articles dated 2020–2024 were published on maridadymotors.com and are reproduced with their original wording. Regulations, rates and
            requirements may have changed since—please confirm current details with Maridady Motors.
          </Notice>
          <BlogIndex posts={posts} />
        </div>
      </section>
    </>
  );
}
