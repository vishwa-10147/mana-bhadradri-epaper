import Link from "next/link";
import { categoryLabel } from "@/site.config";
import { cardImage, when, type Card } from "@/lib/news";

// One story: picture (with a play mark for videos), category, title. "big" is the lead story of a block.
export default function ArticleCard({ a, big = false, row = false }: { a: Card; big?: boolean; row?: boolean }) {
  const img = cardImage(a);
  return (
    <Link href={`/news/${a.id}`} className={`card-n${big ? " big" : ""}${row ? " row" : ""}`}>
      <div className="pic">
        {img ? <img src={img} alt="" loading="lazy" /> : <div className="nopic">{categoryLabel(a.category)}</div>}
        {a.youtube_id && <span className="play" role="img" aria-label="వీడియో" />}
      </div>
      <div className="txt">
        {!row && <span className="cat">{categoryLabel(a.category)}</span>}
        <h3>{a.title}</h3>
        {big && a.summary && <p>{a.summary}</p>}
        <time dateTime={a.created_at}>{when(a.created_at)}</time>
      </div>
    </Link>
  );
}
