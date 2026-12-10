import test from "node:test";
import assert from "node:assert/strict";
import { parseStory } from "../lib/story.ts";

test("parseStory reads the toolbar marks", () => {
  const body = "First **big** news.\nSecond line.\n\n## Sub\n\n> said this\n> and that\n\n- one\n- two\n\nhttps://youtu.be/dQw4w9WgXcQ\n\n<script>x</script>";
  assert.deepEqual(parseStory(body), [
    { kind: "p", text: [{ bold: false, text: "First " }, { bold: true, text: "big" }, { bold: false, text: " news.\nSecond line." }] },
    { kind: "h2", text: [{ bold: false, text: "Sub" }] },
    { kind: "quote", text: [{ bold: false, text: "said this\nand that" }] },
    { kind: "list", items: [[{ bold: false, text: "one" }], [{ bold: false, text: "two" }]] },
    { kind: "video", id: "dQw4w9WgXcQ" },
    { kind: "p", text: [{ bold: false, text: "<script>x</script>" }] }, // stays text: React escapes it
  ]);
  assert.deepEqual(parseStory("  \n\n "), []);
  assert.deepEqual(parseStory("dQw4w9WgXcQ"), [{ kind: "p", text: [{ bold: false, text: "dQw4w9WgXcQ" }] }]); // a bare id is just text
});
