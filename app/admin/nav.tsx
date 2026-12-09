import Link from "next/link";
import { logout } from "./actions";

// Tabs at the top of each admin page.
export default function AdminNav({ on }: { on: "news" | "epaper" }) {
  const tab = (href: string, label: string, active: boolean) => (
    <Link href={href} className={`rounded px-3 py-2 ${active ? "bg-black text-white" : "border"}`}>{label}</Link>
  );
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-2">
      {tab("/admin/news", "News & videos", on === "news")}
      {tab("/admin", "E-paper", on === "epaper")}
      <a href="/" target="_blank" className="px-2 py-2 text-sm underline">View site</a>
      <form action={logout} className="ml-auto"><button className="rounded border px-3 py-2">Sign out</button></form>
    </nav>
  );
}
