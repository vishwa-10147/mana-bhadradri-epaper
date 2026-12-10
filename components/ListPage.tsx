import Masthead from "@/components/Masthead";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import type { Card } from "@/lib/news";

// Category, latest and video pages: a heading and a grid of stories.
export default function ListPage({ active, title, items }: { active: string; title: string; items: Card[] }) {
  return (
    <div className="site">
      <Masthead active={active} />
      <main className="wrap">
        <h1 className="page-title">{title}</h1>
        {items.length === 0 ? <p className="muted">ఇక్కడ ఇంకా వార్తలు లేవు.</p> : (
          <div className="grid">{items.map((a) => <ArticleCard key={a.id} a={a} />)}</div>
        )}
      </main>
      <Footer />
    </div>
  );
}
