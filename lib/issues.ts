import { anon } from "@/lib/supabase/anon";
import { BUCKET } from "@/lib/storage";
import { DATE_RE } from "@/lib/clip";

export type Edition = { slug: string; name: string };
export type Page = { w: number; h: number; img: string; thumb: string; path: string };
export type Issue = { id: number; edition: string; date: string; pdfPath: string; pages: Page[] };

const LINK_SECONDS = 3600; // signed links for page images; a reader page is rendered per request

export async function getEditions(): Promise<Edition[]> {
  const { data, error } = await anon().from("editions").select("slug, name").order("id");
  if (error) throw error;
  return data;
}

/** A published issue with signed image links, or null. */
export async function getIssue(edition: string, date: string): Promise<Issue | null> {
  if (!DATE_RE.test(date)) return null;
  const db = anon();
  const { data, error } = await db
    .from("issues")
    .select("id, issue_date, pdf_path, editions!inner(slug), pages(page_no, image_path, thumb_path, width, height)")
    .eq("editions.slug", edition)
    .eq("issue_date", date)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const pages = [...data.pages].sort((a, b) => a.page_no - b.page_no);
  const paths = pages.flatMap((p) => [p.image_path, p.thumb_path]);
  const { data: links, error: linkError } = await db.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
  if (linkError) throw linkError;
  return {
    id: data.id,
    edition,
    date,
    pdfPath: data.pdf_path,
    pages: pages.map((p, i) => ({
      w: p.width,
      h: p.height,
      path: p.image_path,
      img: links[2 * i].signedUrl ?? "",
      thumb: links[2 * i + 1].signedUrl ?? "",
    })),
  };
}

/** Published dates for an edition, newest first. */
export async function listDates(edition: string): Promise<string[]> {
  // shortcut: newest 400 dates only (about a year), enough for the date picker's range
  const { data, error } = await anon()
    .from("issues")
    .select("issue_date, editions!inner(slug)")
    .eq("editions.slug", edition)
    .order("issue_date", { ascending: false })
    .limit(400);
  if (error) throw error;
  return data.map((r) => r.issue_date);
}
