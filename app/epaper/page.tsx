import { redirect } from "next/navigation";
import { site } from "@/site.config";
import { getEditions, listDates } from "@/lib/issues";
import { todayIn } from "@/lib/clip";

export const dynamic = "force-dynamic";

// E-paper: today's paper in Indian time, or the latest one if today's isn't up yet.
export default async function Epaper() {
  const [first] = await getEditions();
  if (!first) return <main className="empty"><h1>{site.name}</h1><p>త్వరలో వస్తోంది.</p></main>;
  const today = todayIn(site.timeZone);
  const dates = await listDates(first.slug);
  redirect(`/${first.slug}/${dates.includes(today) ? today : (dates[0] ?? today)}/1`);
}
