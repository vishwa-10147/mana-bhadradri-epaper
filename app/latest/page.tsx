import ListPage from "@/components/ListPage";
import { latest } from "@/lib/news";

export const dynamic = "force-dynamic";
export const metadata = { title: "తాజా వార్తలు" };

// shortcut: newest 60 only, add "older" paging once there are more
export default async function Latest() {
  return <ListPage active="/latest" title="తాజా వార్తలు" items={await latest(60)} />;
}
