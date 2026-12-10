import { parseStory, type Inline } from "@/lib/story";

const text = (parts: Inline[]) => parts.map((p, i) => (p.bold ? <strong key={i}>{p.text}</strong> : p.text));

// Renders the admin's story marks as elements; never as raw HTML, so pasted tags show as text.
export default function StoryBody({ body }: { body: string }) {
  return parseStory(body).map((b, i) => {
    switch (b.kind) {
      case "h2": return <h2 key={i} className="sub">{text(b.text)}</h2>;
      case "quote": return <blockquote key={i}>{text(b.text)}</blockquote>;
      case "list": return <ul key={i}>{b.items.map((it, j) => <li key={j}>{text(it)}</li>)}</ul>;
      case "video": return (
        <div key={i} className="yt">
          <iframe src={`https://www.youtube-nocookie.com/embed/${b.id}?rel=0`} title="YouTube" allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" />
        </div>
      );
      default: return <p key={i}>{text(b.text)}</p>;
    }
  });
}
