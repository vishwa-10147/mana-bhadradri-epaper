"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BUCKET, removeFolder } from "@/lib/storage";
import { pdfToPages } from "./pdf-to-pages";

type Edition = { id: number; slug: string; name: string };

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the admin's own time zone

export default function UploadForm({ editions, defaultEdition, defaultDate }: {
  editions: Edition[];
  defaultEdition?: string;
  defaultDate?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const edition = editions.find((ed) => ed.slug === form.get("edition"))!;
    const date = String(form.get("date"));
    const file = form.get("pdf") as File;

    const supabase = createClient();
    const { data: existing } = await supabase
      .from("issues").select("published").eq("edition_id", edition.id).eq("issue_date", date).maybeSingle();
    if (existing && !confirm(
      `An issue for ${edition.name} on ${date} already exists${existing.published ? " and is PUBLISHED" : ""}. Replace it?`,
    )) return;

    // A fresh folder per upload: a replace never overwrites files a reader may have cached.
    const folder = `${edition.slug}/${date}/${crypto.randomUUID()}`;
    const storage = supabase.storage.from(BUCKET);
    const put = async (name: string, body: Blob, contentType: string) => {
      const { error } = await storage.upload(`${folder}/${name}`, body, { contentType });
      if (error) throw error;
    };

    setBusy(true);
    setError("");
    setProgress(0);
    try {
      setStatus("Uploading PDF…");
      await put("full.pdf", file, "application/pdf");

      const sizes: [number, number][] = [];
      for await (const page of pdfToPages(file)) {
        setStatus(`Converting and uploading page ${page.pageNo} of ${page.total}…`);
        await put(`p${page.pageNo}.webp`, page.image, "image/webp");
        await put(`p${page.pageNo}-thumb.webp`, page.thumb, "image/webp");
        sizes.push([page.width, page.height]);
        setProgress(page.pageNo / page.total);
      }

      setStatus("Saving…");
      const { data: oldFolder, error } = await supabase.rpc("save_issue", {
        p_edition: edition.id, p_date: date, p_folder: folder, p_pages: sizes,
      });
      if (error) throw error;
      if (oldFolder) await removeFolder(supabase, oldFolder).catch(() => {}); // leftovers stay private
      formEl.reset(); // Next keeps this page alive in the background, so leave it clean for the next upload
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      await removeFolder(supabase, folder).catch(() => {});
    } finally {
      setStatus("");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        Edition
        <select name="edition" defaultValue={defaultEdition} required className="rounded border px-3 py-2">
          {editions.map((ed) => <option key={ed.id} value={ed.slug}>{ed.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Date
        <input name="date" type="date" defaultValue={defaultDate ?? today()} required className="rounded border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1">
        PDF
        <input name="pdf" type="file" accept="application/pdf" required className="rounded border px-3 py-2" />
      </label>
      <button disabled={busy} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        {busy ? "Working…" : "Upload"}
      </button>
      {busy && <progress value={progress} className="w-full" aria-label="Upload progress" />}
      <p aria-live="polite">{status}</p>
      {error && <p role="alert" className="text-red-600">Upload failed: {error}</p>}
      <p className="text-sm text-gray-500">New uploads stay private until you publish them. Keep this tab open until it finishes.</p>
    </form>
  );
}
