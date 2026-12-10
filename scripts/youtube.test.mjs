import test from "node:test";
import assert from "node:assert/strict";
import { youtubeId } from "../lib/youtube.ts";

test("youtubeId reads every common link shape", () => {
  const id = "dQw4w9WgXcQ";
  for (const link of [
    id,
    `https://www.youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?feature=share&v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `youtu.be/${id}`,
    `https://youtube.com/shorts/${id}?feature=share`,
    `https://www.youtube.com/live/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `  https://www.youtube.com/watch?v=${id}  `,
  ]) assert.equal(youtubeId(link), id, link);
});

test("youtubeId rejects non-YouTube and broken links", () => {
  for (const link of ["", "hello", "https://example.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/watch?v=short", "https://www.youtube.com/@channel"])
    assert.equal(youtubeId(link), null, link);
});
