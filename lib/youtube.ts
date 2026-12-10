// Pure helper, no imports, so node --test can load it.

/** The 11-character video id from any YouTube link (watch, youtu.be, shorts, live, embed) or a bare id; null if none. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, kind, rest] = u.pathname.split("/");
    id = kind === "watch" ? u.searchParams.get("v") : ["shorts", "live", "embed", "v"].includes(kind) ? rest : null;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
