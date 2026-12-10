"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel, site } from "@/site.config";
import { youtubeId } from "@/lib/youtube";
import StoryBody from "@/components/StoryBody";
import PlacePicker, { type Slot } from "./place-picker";

const BUCKET = "news"; // lib/news.ts NEWS_BUCKET; not imported because that file pulls in the server-side client
const MAX_WIDTH = 1600;

type Article = {
  id: number; title: string; summary: string | null; body: string | null; category: string;
  image_path: string | null; image_caption: string | null; youtube_id: string | null; reporter: string | null; place: string | null;
  slot: Slot; breaking: boolean; published: boolean; publish_at: string;
};
type When = "now" | "later" | "draft";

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

// "YYYY-MM-DDTHH:mm" in the admin's own time zone, for <input type="datetime-local">.
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

// Toolbar buttons: what each inserts around the selected text (or on a new block).
const MARKS: { label: string; title: string; wrap?: [string, string]; block?: string }[] = [
  { label: "Bold", title: "Bold", wrap: ["**", "**"] },
  { label: "Heading", title: "Subheading", block: "## " },
  { label: "Quote", title: "Quote", block: "> " },
  { label: "List", title: "List", block: "- " },
  { label: "Video", title: "Video inside the story (paste a YouTube link after it)", block: "https://youtu.be/" },
];

export default function ArticleForm({ article }: { article: Article | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState(article?.youtube_id ? `https://youtu.be/${article.youtube_id}` : "");
  const [removeImage, setRemoveImage] = useState(false);
  const [newImage, setNewImage] = useState<string | null>(null);
  const [title, setTitle] = useState(article?.title ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [caption, setCaption] = useState(article?.image_caption ?? "");
  const [reporter, setReporter] = useState(article?.reporter ?? "");
  const [place, setPlace] = useState(article?.place ?? "");
  const [category, setCategory] = useState(article?.category ?? site.categories[0].slug);
  const scheduled = article && new Date(article.publish_at) > new Date();
  const [when, setWhen] = useState<When>(!article ? "now" : !article.published ? "draft" : scheduled ? "later" : "now");
  const [at, setAt] = useState(localInput(scheduled ? new Date(article.publish_at) : new Date(Date.now() + 3600e3)));
  const [preview, setPreview] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<[number, number] | null>(null); // where to put the cursor after a toolbar insert
  useLayoutEffect(() => {
    if (!caret.current) return;
    bodyRef.current!.focus();
    bodyRef.current!.setSelectionRange(...caret.current);
    caret.current = null;
  }, [body]);
  const vid = link.trim() ? youtubeId(link) : null;
  const supabase = createClient();
  const currentImage = newImage ?? (article?.image_path && !removeImage
    ? supabase.storage.from(BUCKET).getPublicUrl(article.image_path).data.publicUrl : null);

  function mark(m: (typeof MARKS)[number]) {
    const el = bodyRef.current!;
    const [s, e] = [el.selectionStart, el.selectionEnd];
    const picked = body.slice(s, e);
    if (m.wrap) {
      const word = picked || "text";
      caret.current = [s + m.wrap[0].length, s + m.wrap[0].length + word.length]; // keep the word selected to type over
      setBody(body.slice(0, s) + m.wrap[0] + word + m.wrap[1] + body.slice(e));
      return;
    }
    // A block mark starts its own paragraph; the cursor lands right after the mark, ready to type.
    const before = body.slice(0, s);
    const gap = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const lines = picked.split("\n").map((l) => m.block + l).join("\n");
    const end = s + gap.length + lines.length;
    caret.current = [end, end];
    setBody(before + gap + lines + "\n\n" + body.slice(e).replace(/^\n+/, ""));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (link.trim() && !vid) return setError("That YouTube link doesn't look right. Copy it again from the YouTube app (Share → Copy link).");
    if (when === "later" && !(new Date(at) > new Date())) return setError("Pick a time in the future for a scheduled story.");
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
      const clean = (v: string) => v.trim() || null;
      // "Publish now" keeps an already-live story's time, so editing it doesn't move it to the top again.
      const keepTime = article?.published && !scheduled;
      const row = {
        title: title.trim(),
        summary: clean(summary),
        body: clean(body),
        category,
        image_path,
        image_caption: image_path ? clean(caption) : null,
        reporter: clean(reporter),
        place: clean(place),
        youtube_id: vid,
        slot: String(form.get("slot")) as Slot,
        breaking: form.get("breaking") === "on",
        published: when !== "draft",
        publish_at: when === "later" ? new Date(at).toISOString() : keepTime ? article.publish_at : new Date().toISOString(),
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
  const choice = (value: When, label: string) => (
    <label className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 ${when === value ? "border-black bg-gray-100 font-medium" : ""}`}>
      <input type="radio" name="when" value={value} checked={when === value} onChange={() => setWhen(value)} className="h-4 w-4" />
      {label}
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <PlacePicker
        slot={article?.slot ?? "section"}
        breaking={article?.breaking ?? false}
        title={title}
        section={categoryLabel(category)}
        hasVideo={!!vid}
      />

      <label className="flex flex-col gap-1">
        Headline *
        <input name="title" required minLength={3} maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Section *
        <select name="category" required value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
          {site.categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Short summary (one or two lines, optional)
        <textarea name="summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          Reporter (optional)
          <input name="reporter" value={reporter} onChange={(e) => setReporter(e.target.value)} className={input} />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          Place (optional)
          <input name="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="భద్రాచలం" className={input} />
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="body">Story</label>
        <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
          {MARKS.map((m) => (
            <button key={m.title} type="button" title={m.title} aria-label={m.title} onClick={() => mark(m)}
              className="rounded border bg-gray-50 px-3 py-1.5 text-sm font-semibold">{m.label}</button>
          ))}
        </div>
        <textarea id="body" name="body" ref={bodyRef} rows={12} value={body} onChange={(e) => setBody(e.target.value)} className={input} />
        <p className="text-xs text-gray-500">Leave an empty line between paragraphs. Select words, then tap a button. "Video" puts a second YouTube video inside the story: paste its link after it.</p>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">Photo (optional)</legend>
        {currentImage && (
          <div className="flex items-center gap-3">
            <img src={currentImage} alt="" className="h-20 rounded" />
            {!newImage && <button type="button" onClick={() => setRemoveImage(true)} className="rounded border px-2 py-1 text-sm">Remove photo</button>}
          </div>
        )}
        <input name="image" type="file" accept="image/*" className={`${input} w-full min-w-0`}
          onChange={(e) => { const f = e.target.files?.[0]; setNewImage(f ? URL.createObjectURL(f) : null); }} />
        {currentImage && (
          <input name="image_caption" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption (optional)" className={input} />
        )}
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
        <p className="text-sm text-gray-500">The video plays at the top of the article and shows in the Videos section.</p>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">When should it go live?</legend>
        {choice("now", article?.published && !scheduled ? "Live on the site" : "Publish now")}
        {choice("later", "Schedule for later")}
        {when === "later" && (
          <input type="datetime-local" name="publish_at" value={at} onChange={(e) => setAt(e.target.value)} required className={input} />
        )}
        {choice("draft", "Save as draft (hidden from readers)")}
      </fieldset>

      <div className="flex gap-2">
        <button type="button" onClick={() => setPreview(true)} className="flex-1 rounded border px-3 py-3">Preview</button>
        <button disabled={busy} className="flex-[2] rounded bg-black px-3 py-3 text-white disabled:opacity-50">
          {busy ? "Saving…" : when === "draft" ? "Save draft" : when === "later" ? "Schedule" : article ? "Save changes" : "Post article"}
        </button>
      </div>
      {error && <p role="alert" className="text-red-600">Could not save: {error}</p>}

      {preview && (
        <div className="fixed inset-0 z-20 overflow-y-auto bg-[#f3f2ef]" role="dialog" aria-modal="true" aria-label="Preview">
          <div className="sticky top-0 flex items-center justify-between bg-black px-4 py-2 text-white">
            <span>Preview: how readers will see it</span>
            <button type="button" onClick={() => setPreview(false)} className="rounded border border-white px-3 py-1">Close</button>
          </div>
          <div className="site"><main className="wrap">
            <article className="story">
              <span className="cat">{categoryLabel(category)}</span>
              <h1>{title || "Headline"}</h1>
              {summary && <p className="dek">{summary}</p>}
              <p className="byline">
                {reporter && <span>✍ {reporter}</span>}
                {place && <span>📍 {place}</span>}
              </p>
              {vid ? (
                <div className="yt"><iframe src={`https://www.youtube-nocookie.com/embed/${vid}?rel=0`} title="Video" allowFullScreen /></div>
              ) : currentImage && <figure><img className="hero" src={currentImage} alt="" />{caption && <figcaption>{caption}</figcaption>}</figure>}
              <StoryBody body={body} />
              {vid && currentImage && <figure><img className="hero" src={currentImage} alt="" />{caption && <figcaption>{caption}</figcaption>}</figure>}
            </article>
          </main></div>
        </div>
      )}
    </form>
  );
}
