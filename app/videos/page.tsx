import ListPage from "@/components/ListPage";
import { videos } from "@/lib/news";

export const dynamic = "force-dynamic";
export const metadata = { title: "వీడియోలు" };

export default async function Videos() {
  return <ListPage active="/videos" title="వీడియోలు" items={await videos(60)} />;
}
