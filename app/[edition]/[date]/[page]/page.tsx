import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/site.config";
import { getEditions, getIssue, listDates } from "@/lib/issues";
import { todayIn } from "@/lib/clip";
import Reader from "@/components/Reader";
import Header from "@/components/Header";
import Masthead from "@/components/Masthead";

export const dynamic = "force-dynamic";

type Params = Promise<{ edition: string; date: string; page: string }>;

const longDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("te-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { edition, date, page } = await params;
  const name = (await getEditions()).find((e) => e.slug === edition)?.name ?? edition;
  return { title: `${name}, ${longDate(date)}, పేజీ ${page}` };
}

export default async function ReaderPage({ params }: { params: Params }) {
  const { edition, date, page } = await params;
  const editions = await getEditions();
  const current = editions.find((e) => e.slug === edition);
  if (!current) notFound();
  const [dates, issue] = await Promise.all([listDates(edition), getIssue(edition, date)]);
  const header = <><Masthead active="/epaper" /><Header editions={editions} edition={edition} date={date} dates={dates} today={todayIn(site.timeZone)} /></>;

  if (!issue) {
    return (
      <div className="app">
        {header}
        <main className="empty">
          <h1>ఈ తేదీకి పత్రిక అందుబాటులో లేదు</h1>
          <p>{longDate(date)} నాటి {current.name} పత్రిక ఇంకా రాలేదు.</p>
          {dates[0] && (
            <p>
              <Link href={`/${edition}/${dates[0]}/1`}>తాజా పత్రిక చదవండి ({longDate(dates[0])})</Link>
            </p>
          )}
        </main>
      </div>
    );
  }

  const n = Number(page);
  if (!Number.isInteger(n) || n < 1 || n > issue.pages.length) notFound();

  return (
    <div className="app">
      {header}
      <Reader issue={issue} page={n} />
    </div>
  );
}
