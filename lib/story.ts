// Pure helper, no "@/" imports, so node --test can load it.
import { youtubeId } from "./youtube.ts";

// The admin's story text, in a few simple marks the toolbar inserts:
//   ## Subheading      > quote      - list item      **bold**      a YouTube link on its own line
// Blocks are separated by an empty line.
export type Inline = { bold: boolean; text: string };
export type Block =
  | { kind: "p" | "h2" | "quote"; text: Inline[] }
  | { kind: "list"; items: Inline[][] }
  | { kind: "video"; id: string };

export function inline(s: string): Inline[] {
  return s.split(/\*\*(.+?)\*\*/s).map((text, i) => ({ bold: i % 2 === 1, text })).filter((x) => x.text);
}

export function parseStory(body: string): Block[] {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b): Block => {
      const lines = b.split("\n");
      const id = lines.length === 1 ? youtubeId(b) : null;
      if (id && /youtu/.test(b)) return { kind: "video", id };
      if (b.startsWith("## ")) return { kind: "h2", text: inline(b.slice(3)) };
      if (lines.every((l) => l.startsWith(">"))) return { kind: "quote", text: inline(lines.map((l) => l.replace(/^>\s?/, "")).join("\n")) };
      if (lines.every((l) => /^[-•*]\s/.test(l))) return { kind: "list", items: lines.map((l) => inline(l.replace(/^[-•*]\s+/, ""))) };
      return { kind: "p", text: inline(b) };
    });
}
