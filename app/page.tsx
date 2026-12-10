import Link from "next/link";
import { site } from "@/site.config";
import { inCategory, inSlot, latest, videos, when } from "@/lib/news";
import Masthead from "@/components/Masthead";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";

export const dynamic = "force-dynamic";

// Home: top stories, latest list, videos, then a block per category.
export default async function Home() {
  const [leads, tops, recent, vids, ...cats] = await Promise.all([
    inSlot("lead", 1),
    inSlot("top", 4),
    latest(15),
    videos(4),
    ...site.categories.map((c) => inCategory(c.slug, 5)),
  ]);
  // The admin picks each story's place (main headline / top stories); empty places fill with the newest stories.
  const lead = [...new Map([...leads, ...tops, ...recent].map((a) => [a.id, a])).values()].slice(0, 5);

  return (
    <div className="site">
      <Masthead active="/" />
      <main className="wrap">
        {lead.length === 0 ? (
          <section className="empty">
            <h1>వార్తలు త్వరలో వస్తాయి</h1>
            <p><Link href="/epaper">నేటి ఈ-పేపర్ చదవండి</Link></p>
          </section>
        ) : (
          <>
            <div className="top">
              <section className="lead" aria-label="ముఖ్య వార్తలు">
                <ArticleCard a={lead[0]} big />
                <div className="side">{lead.slice(1).map((a) => <ArticleCard key={a.id} a={a} row />)}</div>
              </section>
              <aside className="latest">
                <h2><Link href="/latest">తాజా వార్తలు</Link></h2>
                <ol>
                  {recent.slice(0, 10).map((a) => (
                    <li key={a.id}>
                      <Link href={`/news/${a.id}`}>{a.title}</Link>
                      <time dateTime={a.publish_at}>{when(a.publish_at)}</time>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>

            {vids.length > 0 && (
              <section className="videos">
                <h2><Link href="/videos">వీడియోలు</Link><Link href="/videos" className="more">మరిన్ని ›</Link></h2>
                <div className="grid">{vids.map((a) => <ArticleCard key={a.id} a={a} />)}</div>
              </section>
            )}

            {site.categories.map((c, i) =>
              cats[i].length === 0 ? null : (
                <section key={c.slug} className="block">
                  <h2><Link href={`/category/${c.slug}`}>{c.label}</Link><Link href={`/category/${c.slug}`} className="more">మరిన్ని ›</Link></h2>
                  <div className="block-body">
                    <ArticleCard a={cats[i][0]} big />
                    <div className="side">{cats[i].slice(1).map((a) => <ArticleCard key={a.id} a={a} row />)}</div>
                  </div>
                </section>
              ),
            )}

            <Link href="/epaper" className="epaper-band">📰 నేటి ఈ-పేపర్ చదవండి ›</Link>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
