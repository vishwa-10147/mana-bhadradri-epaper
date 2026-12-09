/* eslint-disable @typescript-eslint/no-require-imports */
// Reader flow against local Supabase with the app on :3000 (same setup as admin.e2e.cjs, start from no issues).
// Uploads through the admin panel: main 2026-12-09 and 2026-12-08 published, khammam 2026-12-09 left as a draft.
// Usage: node tests/reader.e2e.cjs <published.pdf> <draft.pdf> [screenshot dir]
const { chromium, devices } = require("playwright");
const assert = require("assert");
const [pdfA, pdfB, shots] = process.argv.slice(2);
const B = "http://localhost:3000";
const shot = (p, name) => shots && p.screenshot({ path: `${shots}/${name}.png` });

async function upload(page, edition, date, pdf, publish) {
  await page.goto(`${B}/admin/upload?edition=${edition}&date=${date}`);
  await page.setInputFiles("input[name=pdf]", pdf); await page.click("button:has-text('Upload')");
  await page.waitForURL(B + "/admin", { timeout: 60000, waitUntil: "commit" });
  const row = page.locator("tr", { hasText: date }).filter({ hasText: edition === "main" ? "ప్రధాన" : "ఖమ్మం" });
  await row.getByText("Draft (private)").waitFor();
  if (publish) { await row.locator("button:has-text('Publish')").click(); await row.getByText("Published", { exact: true }).waitFor(); }
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const admin = await browser.newPage();
  await admin.goto(B + "/admin/login");
  await admin.fill("input[name=email]", "admin@example.com"); await admin.fill("input[name=password]", "testpass123");
  await admin.click("button"); await admin.waitForURL(B + "/admin", { waitUntil: "commit" });
  await upload(admin, "main", "2026-12-09", pdfA, true);
  await upload(admin, "main", "2026-12-08", pdfA, true);
  await upload(admin, "khammam", "2026-12-09", pdfB, false);
  await shot(admin, "8-admin-issues");
  console.log("ok: issues uploaded");

  const d = await browser.newPage({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: shots ? 2 : 1 });
  d.on("pageerror", (e) => errs.push(e.message));
  await d.goto(B + "/epaper"); await d.waitForURL(/\/main\/\d{4}-\d{2}-\d{2}\/1$/); await d.waitForLoadState("networkidle");
  assert.equal(await d.locator(".page img").evaluate((i) => i.naturalWidth), 2000); console.log("ok: /epaper opens latest paper, signed image loads");
  await shot(d, "1-desktop-today");
  await d.keyboard.press("ArrowRight"); await d.waitForURL(/\/2$/); console.log("ok: arrow key turns page");

  const pdf = await d.request.get(d.url().replace(/\/(main)\/([\d-]+)\/\d+$/, "/api/pdf/$1/$2"), { maxRedirects: 0 });
  assert.equal(pdf.status(), 302); assert.match(pdf.headers().location, /token=/); console.log("ok: PDF redirects to a signed link");

  await d.getByRole("button", { name: "క్లిప్", exact: true }).click();
  const img = d.locator(".ReactCrop img"); await img.waitFor(); const bb = await img.boundingBox();
  await d.mouse.move(bb.x + bb.width * 0.05, bb.y + bb.height * 0.12); await d.mouse.down();
  await d.mouse.move(bb.x + bb.width * 0.36, bb.y + bb.height * 0.45, { steps: 10 }); await d.mouse.up();
  await d.getByRole("button", { name: "క్లిప్ చేయండి" }).click();
  await d.locator(".card img").waitFor(); await d.waitForFunction(() => document.querySelector(".card img").naturalWidth > 0);
  await shot(d, "4-desktop-clip-share");
  const clip = await d.locator(".card input").inputValue();
  await d.goto(clip); assert.match(await d.content(), /og:image/); await shot(d, "5-clip-page"); console.log("ok: clip page with preview", clip);

  // Drafts stay hidden from readers.
  await d.goto(B + "/khammam/2026-12-09/1"); await d.getByText("అందుబాటులో లేదు").waitFor(); await shot(d, "6-not-available");
  assert.equal((await d.request.get(B + "/api/pdf/khammam/2026-12-09", { maxRedirects: 0 })).status(), 404);
  assert.equal((await d.request.get(B + "/api/clip/khammam/2026-12-09/1/0,0,300,300")).status(), 404);
  console.log("ok: draft hidden from reader, PDF and clips");

  const m = await browser.newPage({ ...devices["iPhone 13"] });
  m.on("pageerror", (e) => errs.push(e.message));
  await m.goto(B + "/main/2026-12-09/1"); await m.waitForLoadState("networkidle"); await shot(m, "7-phone-reader");
  assert.deepEqual(errs, []); console.log("ok: no page errors");
  await browser.close();
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
