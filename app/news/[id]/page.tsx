import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabel, site } from "@/site.config";
import { cardImage, getArticle, inCategory, when } from "@/lib/news";
import Masthead from "@/components/Masthead";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import ShareButtons from "@/components/ShareButtons";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const a = await getArticle((await params).id);
  if (!a) return {};
  const img = cardImage(a);
  return {
    title: a.title,
    description: a.summary ?? site.tagline,
    openGraph: { title: a.title, description: a.summary ?? undefined, images: img ? [img] : undefined, type: "article" },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { id } = await params;
  const a = await getArticle(id);
  if (!a) notFound();
  const related = (await inCategory(a.category, 7)).filter((r) => r.id !== a.id).slice(0, 6);
  const img = cardImage(a);
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/news/${a.id}`;

  return (
    <div className="site">
      <Masthead active={`/category/${a.category}`} />
      <main className="wrap story-wrap">
        <article className="story">
          <Link href={`/category/${a.category}`} className="cat">{categoryLabel(a.category)}</Link>
          <h1>{a.title}</h1>
          {a.summary && <p className="dek">{a.summary}</p>}
          <time dateTime={a.created_at}>{when(a.created_at)}</time>
          {a.youtube_id ? (
            <div className="yt">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${a.youtube_id}?rel=0`}
                title={a.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : img && <img className="hero" src={img} alt="" />}
          {a.body?.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
          {a.youtube_id && img && a.image_path && <img className="hero" src={img} alt="" />}
          <ShareButtons url={url} text={a.title} />
        </article>
        {related.length > 0 && (
          <aside className="related">
            <h2>ఇవి కూడా చదవండి</h2>
            {related.map((r) => <ArticleCard key={r.id} a={r} row />)}
          </aside>
        )}
      </main>
      <Footer />
    </div>
  );
}
