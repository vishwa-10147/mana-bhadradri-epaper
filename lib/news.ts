import { anon } from "@/lib/supabase/anon";
import { site } from "@/site.config";

export const NEWS_BUCKET = "news";
const FIELDS = "id, title, summary, category, image_path, youtube_id, publish_at";

export type Card = {
  id: number;
  title: string;
  summary: string | null;
  category: string;
  image_path: string | null;
  youtube_id: string | null;
  publish_at: string;
};
export type Article = Card & { body: string | null; reporter: string | null; place: string | null; image_caption: string | null };

/** Picture for a card: the uploaded photo, else the video's YouTube thumbnail, else none. */
export function cardImage(a: Pick<Card, "image_path" | "youtube_id">): string | null {
  if (a.image_path) return anon().storage.from(NEWS_BUCKET).getPublicUrl(a.image_path).data.publicUrl;
  if (a.youtube_id) return `https://i.ytimg.com/vi/${a.youtube_id}/hqdefault.jpg`;
  return null;
}

export const when = (iso: string) =>
  new Date(iso).toLocaleString("te-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: site.timeZone });

// Readers use the anonymous client, so row level security shows published articles only.
const base = () => anon().from("articles").select(FIELDS);
type Query = ReturnType<typeof base>;

async function list(limit: number, filter: (q: Query) => Query = (q) => q) {
  const { data, error } = await filter(base()).order("publish_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data as Card[];
}

export const latest = (limit = 20) => list(limit);
export const inCategory = (slug: string, limit = 20) => list(limit, (q) => q.eq("category", slug));
export const videos = (limit = 20) => list(limit, (q) => q.not("youtube_id", "is", null));
export const inSlot = (slot: "lead" | "top", limit: number) => list(limit, (q) => q.eq("slot", slot));
export const breaking = () => list(10, (q) => q.eq("breaking", true));

export async function getArticle(id: string): Promise<Article | null> {
  if (!/^\d{1,9}$/.test(id)) return null;
  const { data, error } = await anon().from("articles").select(`${FIELDS}, body, reporter, place, image_caption`).eq("id", Number(id)).maybeSingle();
  if (error) throw error;
  return data;
}
