import test from "node:test";
import assert from "node:assert/strict";
import { parseBox, todayIn } from "../lib/clip.ts";

test("parseBox clamps to the page and rejects junk", () => {
  assert.deepEqual(parseBox("10,20,300,400", 1000, 1500), { x: 10, y: 20, w: 300, h: 400 });
  assert.deepEqual(parseBox("900,1400,500,500", 1000, 1500), { x: 900, y: 1400, w: 100, h: 100 });
  assert.equal(parseBox("1000,0,50,50", 1000, 1500), null);
  assert.equal(parseBox("1,2,3", 1000, 1500), null);
  assert.equal(parseBox("-1,2,300,300", 1000, 1500), null);
  assert.equal(parseBox("0,0,5,5", 1000, 1500), null);
  assert.equal(parseBox("a,b,c,d", 1000, 1500), null);
});

test("todayIn uses Indian time, not UTC", () => {
  // 20:00 UTC on 9 Dec is 01:30 on 10 Dec in India.
  assert.equal(todayIn("Asia/Kolkata", new Date("2026-12-09T20:00:00Z")), "2026-12-10");
  assert.equal(todayIn("Asia/Kolkata", new Date("2026-12-09T18:00:00Z")), "2026-12-09");
});
