import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import UploadForm from "./upload-form";

export default async function UploadPage({ searchParams }: PageProps<"/admin/upload">) {
  const { edition, date } = await searchParams;
  const supabase = await createClient();
  const { data: editions, error } = await supabase.from("editions").select("id, slug, name").order("name");
  if (error) throw error;
  return (
    <main className="mx-auto max-w-xl p-6">
      <Link href="/admin" className="text-sm underline">← Issues</Link>
      <h1 className="my-4 text-2xl font-semibold">Upload a PDF</h1>
      <UploadForm
        key={`${edition}/${date}`}
        editions={editions}
        defaultEdition={typeof edition === "string" ? edition : undefined}
        defaultDate={typeof date === "string" ? date : undefined}
      />
    </main>
  );
}
