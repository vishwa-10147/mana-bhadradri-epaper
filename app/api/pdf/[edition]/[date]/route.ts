import { anon } from "@/lib/supabase/anon";
import { BUCKET } from "@/lib/storage";
import { getIssue } from "@/lib/issues";

// Download goes through here, never straight to the file: published issues only, 5-minute signed link.
export async function GET(_: Request, { params }: { params: Promise<{ edition: string; date: string }> }) {
  const { edition, date } = await params;
  const issue = await getIssue(edition, date);
  if (!issue) return new Response("Not found", { status: 404 });
  const { data, error } = await anon().storage.from(BUCKET).createSignedUrl(issue.pdfPath, 300, { download: `${edition}-${date}.pdf` });
  if (error) return new Response("Not found", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
