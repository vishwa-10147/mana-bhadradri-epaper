// Pure helpers shared by pages, the clip image route and tests. No imports, so node --test can load it.
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type Box = { x: number; y: number; w: number; h: number };

/** Parse "x,y,w,h" (image pixels) and clamp to the page. Returns null if unusable. */
export function parseBox(s: string, pageW: number, pageH: number): Box | null {
  const n = decodeURIComponent(s).split(",").map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isInteger(v) || v < 0)) return null;
  const [x, y] = n;
  if (x >= pageW || y >= pageH) return null;
  const w = Math.min(n[2], pageW - x);
  const h = Math.min(n[3], pageH - y);
  if (w < 20 || h < 20) return null;
  return { x, y, w, h };
}

/** Today's date in the given time zone as YYYY-MM-DD. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}
