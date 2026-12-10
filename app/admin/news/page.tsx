import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { categoryLabel } from "@/site.config";
import { deleteArticle, setArticlePublished } from "../actions";
import ConfirmButton from "../confirm-button";
import AdminNav from "../nav";

export default async function NewsAdmin() {
  const supabase = await createClient();
  // shortcut: latest 100 only, add paging once there are more
  const { data: articles, error } = await supabase
    .from("articles")
    .select("id, title, category, youtube_id, slot, breaking, published, publish_at")
    .order("publish_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const now = Date.now();

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <AdminNav on="news" />
      <header className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">News & videos</h1>
        <Link href="/admin/news/new" className="rounded bg-black px-3 py-2 text-white">+ New article</Link>
      </header>
      {articles.length === 0 ? (
        <p>No articles yet. Tap “New article” to post the first one. To post a video, paste its YouTube link there.</p>
      ) : (
        <ul className="divide-y border-y">
          {articles.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-3">
              <div>
                <Link href={`/admin/news/${a.id}`} className="font-medium underline-offset-2 hover:underline">{a.title}</Link>
                <div className="mt-1 flex flex-wrap gap-2 text-sm text-gray-600">
                  <span>{categoryLabel(a.category)}</span>
                  <span>{new Date(a.publish_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
                  {a.youtube_id && <span className="text-red-700">▶ Video</span>}
                  {a.slot === "lead" && <span className="text-blue-700">Main headline</span>}
                  {a.slot === "top" && <span className="text-blue-700">Top story</span>}
                  {a.breaking && <span className="text-amber-700">Breaking</span>}
                  {!a.published ? <span className="text-gray-500">Draft (hidden)</span>
                    : Date.parse(a.publish_at) > now ? <span className="text-purple-700">Scheduled</span>
                    : <span className="text-green-700">Live</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <Link href={`/admin/news/${a.id}`} className="rounded border px-2 py-1">Edit</Link>
                {a.published && Date.parse(a.publish_at) <= now && <a href={`/news/${a.id}`} target="_blank" className="rounded border px-2 py-1">View</a>}
                <form action={setArticlePublished.bind(null, a.id, !a.published)}>
                  <button className="rounded border px-2 py-1">{a.published ? "Hide" : "Publish"}</button>
                </form>
                <ConfirmButton action={deleteArticle.bind(null, a.id)} message={`Delete “${a.title}”?`}>Delete</ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
