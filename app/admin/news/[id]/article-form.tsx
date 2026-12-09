"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { site } from "@/site.config";
import { youtubeId } from "@/lib/youtube";

const BUCKET = "news"; // lib/news.ts NEWS_BUCKET; not imported because that file pulls in the server-side client
const MAX_WIDTH = 1600;

type Article = {
  id: number; title: string; summary: string | null; body: string | null; category: string;
  image_path: string | null; youtube_id: string | null; featured: boolean; breaking: boolean; published: boolean;
};

// Phone photos are often 5+ MB: shrink to 1600px WebP in the browser before uploading.
async function toWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_WIDTH / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read this photo"))), "image/webp", 0.82),
  );
}

export default function ArticleForm({ article }: { article: Article | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState(article?.youtube_id ? `https://youtu.be/${article.youtube_id}` : "");
  const [removeImage, setRemoveImage] = useState(false);
  const vid = link.trim() ? youtubeId(link) : null;
  const supabase = createClient();
  const currentImage = article?.image_path && !removeImage
    ? supabase.storage.from(BUCKET).getPublicUrl(article.image_path).data.publicUrl : null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (link.trim() && !vid) return setError("That YouTube link doesn't look right. Copy it again from the YouTube app (Share → Copy link).");
    const file = form.get("image") as File;
    setBusy(true);
    setError("");
    let uploaded: string | null = null;
    try {
      if (file?.size) {
        uploaded = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage.from(BUCKET).upload(uploaded, await toWebp(file), { contentType: "image/webp" });
        if (error) throw error;
      }
      const oldImage = article?.image_path ?? null;
      const image_path = uploaded ?? (removeImage ? null : oldImage);
      const text = (k: string) => String(form.get(k) ?? "").trim() || null;
      const row = {
        title: String(form.get("title")).trim(),
        summary: text("summary"),
        body: text("body"),
        category: String(form.get("category")),
        image_path,
        youtube_id: vid,
        featured: form.get("featured") === "on",
        breaking: form.get("breaking") === "on",
        published: form.get("published") === "on",
      };
      const { error } = article
        ? await supabase.from("articles").update({ ...row, updated_at: new Date().toISOString() }).eq("id", article.id)
        : await supabase.from("articles").insert(row);
      if (error) throw error;
      if (oldImage && oldImage !== image_path) await supabase.storage.from(BUCKET).remove([oldImage]);
      router.push("/admin/news");
      router.refresh();
    } catch (err) {
      if (uploaded) await supabase.storage.from(BUCKET).remove([uploaded]);
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const input = "rounded border px-3 py-2 text-base";
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        Headline *
        <input name="title" required minLength={3} maxLength={300} defaultValue={article?.title} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Section *
        <select name="category" required defaultValue={article?.category ?? site.categories[0].slug} className={input}>
          {site.categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Short summary (one or two lines, optional)
        <textarea name="summary" rows={2} defaultValue={article?.summary ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Story (leave an empty line between paragraphs)
        <textarea name="body" rows={10} defaultValue={article?.body ?? ""} className={input} />
      </label>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">Photo (optional)</legend>
        {currentImage && (
          <div className="flex items-center gap-3">
            <img src={currentImage} alt="" className="h-20 rounded" />
            <button type="button" onClick={() => setRemoveImage(true)} className="rounded border px-2 py-1 text-sm">Remove photo</button>
          </div>
        )}
        <input name="image" type="file" accept="image/*" className={`${input} w-full min-w-0`} />
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">YouTube video (optional)</legend>
        <input
          name="youtube"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste the YouTube link here"
          inputMode="url"
          className={input}
        />
        {link.trim() && !vid && <p className="text-sm text-red-600">Not a YouTube link yet.</p>}
        {vid && (
          <div className="relative aspect-video overflow-hidden rounded bg-black">
            <iframe src={`https://www.youtube-nocookie.com/embed/${vid}`} title="Video preview" allowFullScreen className="absolute inset-0 h-full w-full" />
          </div>
        )}
        <p className="text-sm text-gray-500">The video plays on the article page and shows in the Videos section.</p>
      </fieldset>

      <label className="flex items-center gap-2">
        <input type="checkbox" name="published" defaultChecked={article?.published ?? true} className="h-5 w-5" /> Show on the site
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="featured" defaultChecked={article?.featured} className="h-5 w-5" /> Top story (big on the home page)
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="breaking" defaultChecked={article?.breaking} className="h-5 w-5" /> Breaking news (in the yellow ticker)
      </label>

      <button disabled={busy} className="rounded bg-black px-3 py-3 text-white disabled:opacity-50">
        {busy ? "Saving…" : article ? "Save changes" : "Post article"}
      </button>
      {error && <p role="alert" className="text-red-600">Could not save: {error}</p>}
    </form>
  );
}
