import Link from "next/link";
import { menu, site } from "@/site.config";
import { breaking } from "@/lib/news";

// Logo, river photo, menu and the yellow ticker: the top of every reader page.
export default async function Masthead({ active }: { active: string }) {
  const news = await breaking().catch(() => []); // the ticker must never take the page down
  const lines = news.length ? news.map((a) => ({ text: a.title, href: `/news/${a.id}` })) : site.breaking.map((text) => ({ text, href: "" }));
  return (
    <header className="masthead">
      <div className="mast-top">
        <Link href="/" className="logo">
          <img src="/logo.webp" alt={`${site.name}: ${site.tagline}`} width={1440} height={738} />
        </Link>
        <div className="mast-right">
          <div className="river" aria-hidden />
          <nav className="menu" aria-label="ప్రధాన మెనూ">
            {menu.map((m) => (
              <Link key={m.href} href={m.href} className={m.href === active ? "on" : ""} aria-current={m.href === active ? "page" : undefined}>
                {m.href === "/" && <span aria-hidden>⌂ </span>}
                {m.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="ticker">
        <b>BREAKING NEWS</b>
        <div className="ticker-track">
          {/* Doubled so the scroll loops without a gap. */}
          <div className="ticker-move">
            {[...lines, ...lines].map((l, i) =>
              l.href ? (
                <Link key={i} href={l.href} aria-hidden={i >= lines.length} tabIndex={i >= lines.length ? -1 : undefined}>{l.text}</Link>
              ) : (
                <span key={i} aria-hidden={i >= lines.length}>{l.text}</span>
              ),
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
