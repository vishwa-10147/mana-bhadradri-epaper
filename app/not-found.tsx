import Link from "next/link";

export default function NotFound() {
  return (
    <main className="empty">
      <h1>పేజీ కనబడలేదు</h1>
      <p><Link href="/">హోమ్ పేజీకి వెళ్ళండి</Link></p>
    </main>
  );
}
