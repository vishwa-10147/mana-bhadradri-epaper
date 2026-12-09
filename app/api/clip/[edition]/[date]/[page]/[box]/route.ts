import sharp from "sharp";
import { anon } from "@/lib/supabase/anon";
import { BUCKET } from "@/lib/storage";
import { resolveClip } from "@/lib/resolveClip";

// Crops the article out of the page image. The URL is the clip, so readers never write anything.
export async function GET(_: Request, { params }: { params: Promise<{ edition: string; date: string; page: string; box: string }> }) {
  const { edition, date, page, box } = await params;
  const c = await resolveClip(edition, date, page, box);
  if (!c) return new Response("Not found", { status: 404 });
  const { data, error } = await anon().storage.from(BUCKET).download(c.issue.pages[c.page - 1].path);
  if (error) return new Response("Not found", { status: 404 });
  const jpg = await sharp(Buffer.from(await data.arrayBuffer()))
    .extract({ left: c.box.x, top: c.box.y, width: c.box.w, height: c.box.h })
    .jpeg({ quality: 85 })
    .toBuffer();
  // CDN keeps it an hour, so an unpublished issue stops showing in clips within the hour.
  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
