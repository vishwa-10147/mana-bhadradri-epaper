"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Props = { editions: { slug: string; name: string }[]; edition: string; date: string; dates: string[]; today: string };

// E-paper edition and date pickers (the masthead itself is components/Masthead).
export default function Header({ editions, edition, date, dates, today }: Props) {
  const router = useRouter();
  const oldest = dates[dates.length - 1];
  return (
    <div className="pickers">
        <label>
          <span className="sr">ఎడిషన్</span>
          <select value={edition} onChange={(e) => router.push(`/${e.target.value}/${date}/1`)}>
            {editions.map((e) => (
              <option key={e.slug} value={e.slug}>{e.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr">తేదీ</span>
          <input
            type="date"
            value={date}
            min={oldest}
            max={today}
            onChange={(e) => e.target.value && router.push(`/${edition}/${e.target.value}/1`)}
          />
        </label>
        {date !== today && <Link href={`/${edition}/${today}/1`} className="btn">నేటి పత్రిక</Link>}
    </div>
  );
}
