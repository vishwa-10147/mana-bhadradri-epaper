/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");
const assert = require("assert");
// Needs the same setup as admin.e2e.cjs, plus supabase/news.sql applied.
// Run: SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... node tests/news.e2e.cjs
const URL_ = "http://127.0.0.1:54321";
const anon = createClient(URL_, process.env.SUPABASE_PUBLISHABLE_KEY);
const svc = createClient(URL_, process.env.SUPABASE_SECRET_KEY);
const B = "http://localhost:3000";

(async () => {
  const browser = await chromium.launch();
  // A big "phone photo" to upload.
  const shot = await browser.newPage({ viewport: { width: 3000, height: 2000 } });
  await shot.setContent('<div style="width:3000px;height:2000px;background:linear-gradient(45deg,#c8102e,#0b2c7f)"></div>');
  await shot.screenshot({ path: "/tmp/photo.png" }); await shot.close();

  const page = await browser.newPage();
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto(`${B}/admin/login`);
  await page.fill("input[name=email]", "admin@example.com");
  await page.fill("input[name=password]", "testpass123");
  await page.click("button");
  await page.waitForURL(`${B}/admin`);

  // Post a photo story
  await page.click("text=News & videos");
  await page.click("text=+ New article");
  await page.fill("input[name=title]", "పరీక్ష వార్త ఫోటోతో");
  await page.selectOption("select[name=category]", "bhadrachalam");
  await page.fill("textarea[name=body]", "మొదటి పేరా.\n\nరెండో పేరా.");
  await page.setInputFiles("input[name=image]", "/tmp/photo.png");
  await page.check("input[name=featured]");
  await page.click("text=Post article");
  await page.waitForURL(`${B}/admin/news`);

  // A wrong link is refused, a real one is accepted
  await page.click("text=+ New article");
  await page.fill("input[name=title]", "పరీక్ష వీడియో");
  await page.fill("input[name=youtube]", "https://example.com/abc");
  assert(await page.isVisible("text=Not a YouTube link yet."));
  await page.fill("input[name=youtube]", "https://youtube.com/shorts/dQw4w9WgXcQ?feature=share");
  await page.check("input[name=breaking]");
  await page.click("text=Post article");
  await page.waitForURL(`${B}/admin/news`);

  const { data: rows } = await svc.from("articles").select("*").order("id");
  const photo = rows.find((r) => r.title === "పరీక్ష వార్త ఫోటోతో");
  const video = rows.find((r) => r.title === "పరీక్ష వీడియో");
  assert.equal(video.youtube_id, "dQw4w9WgXcQ");
  assert.match(photo.image_path, /\.webp$/);
  const { data: img } = await anon.storage.from("news").download(photo.image_path);
  assert(img.size < 500_000, `photo shrunk: ${img.size}`);

  // Public pages
  await page.goto(`${B}/`);
  assert(await page.isVisible(`.lead >> text=${photo.title}`));
  assert(await page.isVisible(`.ticker >> text=${video.title}`));
  await page.goto(`${B}/news/${video.id}`);
  assert.equal(await page.getAttribute(".yt iframe", "src"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  await page.goto(`${B}/news/${photo.id}`);
  assert.equal(await page.locator(".story p").count(), 2);
  await page.goto(`${B}/category/bhadrachalam`);
  assert(await page.isVisible(`text=${photo.title}`));
  await page.goto(`${B}/videos`);
  assert(await page.isVisible(`text=${video.title}`));
  assert(!(await page.isVisible(`text=${photo.title}`)));

  // Hidden articles vanish for readers; strangers can't write
  await page.goto(`${B}/admin/news`);
  await page.locator("li", { hasText: photo.title }).locator("button", { hasText: "Hide" }).click();
  await page.waitForTimeout(800);
  assert.equal((await page.goto(`${B}/news/${photo.id}`)).status(), 404);
  const { error: insertErr } = await anon.from("articles").insert({ title: "hack", category: "crime" });
  assert(insertErr, "anonymous insert must fail");
  const { error: upErr } = await anon.storage.from("news").upload("x.webp", new Blob(["x"]), { contentType: "image/webp" });
  assert(upErr, "anonymous upload must fail");

  // Delete removes the photo too
  await page.goto(`${B}/admin/news`);
  await page.locator("li", { hasText: photo.title }).locator("button", { hasText: "Delete" }).click();
  await page.waitForTimeout(800);
  const { data: left } = await svc.storage.from("news").list(photo.image_path.split("/")[0]);
  assert(!left.some((f) => photo.image_path.endsWith(f.name)), "photo file deleted");

  // E-paper still reachable
  assert((await page.goto(`${B}/epaper`)).ok());
  console.log("news e2e: all passed");
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
