import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ListPage from "@/components/ListPage";
import { inCategory } from "@/lib/news";
import { site } from "@/site.config";

export const dynamic = "force-dynamic";
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return { title: site.categories.find((c) => c.slug === slug)?.label };
}

export default async function Category({ params }: { params: Params }) {
  const { slug } = await params;
  const c = site.categories.find((x) => x.slug === slug);
  if (!c) notFound();
  return <ListPage active={`/category/${slug}`} title={c.label} items={await inCategory(slug, 60)} />;
}
