import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BUCKET } from "@/lib/storage";
import { deleteIssue, logout, setPublished } from "./actions";
import ConfirmButton from "./confirm-button";

export default async function IssuesPage() {
  const supabase = await createClient();
  // shortcut: shows the latest 100 issues only, add paging once the archive is bigger
  const { data: issues, error } = await supabase
    .from("issues")
    .select("id, issue_date, pdf_path, page_count, published, updated_at, editions(slug, name)")
    .order("issue_date", { ascending: false })
    .limit(100);
  if (error) throw error;

  // Files are private, so the admin previews through short-lived signed links.
  const { data: links } = issues.length
    ? await supabase.storage.from(BUCKET).createSignedUrls(issues.map((i) => i.pdf_path), 3600)
    : { data: [] };

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Issues</h1>
        <div className="flex gap-3">
          <Link href="/admin/upload" className="rounded bg-black px-3 py-2 text-white">Upload PDF</Link>
          <form action={logout}><button className="rounded border px-3 py-2">Sign out</button></form>
        </div>
      </header>

      {issues.length === 0 ? (
        <p>No issues yet. Upload the first PDF.</p>
      ) : (
        <table className="w-full text-left [&_td]:pr-4 [&_th]:pr-4">
          <thead>
            <tr className="border-b">
              <th className="py-2">Date</th><th>Edition</th><th>Pages</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue, n) => {
              const edition = issue.editions as unknown as { slug: string; name: string };
              return (
                <tr key={issue.id} className="border-b">
                  <td className="py-2">{issue.issue_date}</td>
                  <td>{edition.name}</td>
                  <td>{issue.page_count}</td>
                  <td>
                    <span className={issue.published ? "text-green-700" : "text-gray-500"}>
                      {issue.published ? "Published" : "Draft (private)"}
                    </span>
                  </td>
                  <td className="flex flex-wrap gap-2 py-2">
                    <form action={setPublished.bind(null, issue.id, !issue.published)}>
                      <button className="rounded border px-2 py-1">{issue.published ? "Unpublish" : "Publish"}</button>
                    </form>
                    {links?.[n]?.signedUrl && (
                      <a href={links[n].signedUrl} target="_blank" rel="noreferrer" className="rounded border px-2 py-1">View PDF</a>
                    )}
                    <Link href={`/admin/upload?edition=${edition.slug}&date=${issue.issue_date}`} className="rounded border px-2 py-1">
                      Replace
                    </Link>
                    <ConfirmButton
                      action={deleteIssue.bind(null, issue.id)}
                      message={`Delete the ${edition.name} issue of ${issue.issue_date} and all its files?`}
                    >
                      Delete
                    </ConfirmButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}
