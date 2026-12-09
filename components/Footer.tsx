import Link from "next/link";
import { menu, site } from "@/site.config";

export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <img src="/logo.webp" alt={site.name} width={1440} height={738} />
        <nav aria-label="ఫుటర్ మెనూ">
          {menu.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}
        </nav>
        <p>© {new Date().getFullYear()} {site.name}. {site.tagline}</p>
      </div>
    </footer>
  );
}
