"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { site } from "@/site.config";

type Props = { editions: { slug: string; name: string }[]; edition: string; date: string; dates: string[]; today: string };

export default function Header({ editions, edition, date, dates, today }: Props) {
  const router = useRouter();
  const oldest = dates[dates.length - 1];
  return (
    <header className="masthead">
      <div className="mast-top">
        <Link href="/" className="logo">
          <img src="/logo.webp" alt={`${site.name}: ${site.tagline}`} width={1440} height={738} />
        </Link>
        <div className="mast-right">
          <div className="river" aria-hidden />
          <nav className="menu" aria-label="ప్రధాన మెనూ">
            {site.menu.map((m, i) => (
              <Link key={m.label} href={m.href} className={i === 0 ? "on" : ""}>
                {i === 0 && <span aria-hidden>⌂ </span>}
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
            {[...site.breaking, ...site.breaking].map((t, i) => (
              <span key={i} aria-hidden={i >= site.breaking.length}>{t}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="pickers">
        <label>
          <span className="sr">ఎడిషన్</span>
          <select value={edition} onChange={(e) => router.push(`/${e.target.value}/${date}/1`)}>
            {editions.map((e) => (
              <option key={e.slug} value={e.slug}>{e.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr">తేదీ</span>
          <input
            type="date"
            value={date}
            min={oldest}
            max={today}
            onChange={(e) => e.target.value && router.push(`/${edition}/${e.target.value}/1`)}
          />
        </label>
        {date !== today && <Link href={`/${edition}/${today}/1`} className="btn">నేటి పత్రిక</Link>}
      </div>
    </header>
  );
}
