import { getIssue } from "@/lib/issues";
import { parseBox } from "@/lib/clip";

// Validates every URL part of a clip link; returns null for anything off, including unpublished issues.
export async function resolveClip(edition: string, date: string, page: string, box: string) {
  const issue = await getIssue(edition, date);
  const p = Number(page);
  if (!issue || !Number.isInteger(p) || p < 1 || p > issue.pages.length) return null;
  const { w, h } = issue.pages[p - 1];
  const b = parseBox(box, w, h);
  return b && { issue, page: p, box: b };
}
