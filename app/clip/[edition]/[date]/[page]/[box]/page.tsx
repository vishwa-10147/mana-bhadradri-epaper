import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { site } from "@/site.config";
import { resolveClip } from "@/lib/resolveClip";
import ShareButtons from "@/components/ShareButtons";

type Params = Promise<{ edition: string; date: string; page: string; box: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { edition, date, page, box } = await params;
  const c = await resolveClip(edition, date, page, box);
  if (!c) return {};
  const title = `${site.name} క్లిప్, ${date}, పేజీ ${c.page}`;
  // og:image is what WhatsApp and Facebook show as the preview.
  const image = `/api/clip/${edition}/${date}/${c.page}/${box}`;
  return { title, openGraph: { title, images: [{ url: image, width: c.box.w, height: c.box.h }] }, twitter: { card: "summary_large_image" } };
}

export default async function ClipPage({ params }: { params: Params }) {
  const { edition, date, page, box } = await params;
  const c = await resolveClip(edition, date, page, box);
  if (!c) notFound();
  const h = await headers();
  const url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/clip/${edition}/${date}/${c.page}/${box}`;
  return (
    <main className="clip">
      <Link href="/" className="logo"><img src="/logo.webp" alt={site.name} width={1440} height={738} /></Link>
      <p className="muted">{date} · పేజీ {c.page}</p>
      <img src={`/api/clip/${edition}/${date}/${c.page}/${box}`} alt="క్లిప్ చేసిన వార్త" width={c.box.w} height={c.box.h} />
      <ShareButtons url={url} text={`From ${site.name}`} />
      <p><Link className="btn" href={`/${edition}/${date}/${c.page}`}>పూర్తి పేజీ చూడండి</Link></p>
    </main>
  );
}
