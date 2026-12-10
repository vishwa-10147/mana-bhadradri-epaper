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
  await svc.from("articles").delete().in("title", ["పరీక్ష వార్త ఫోటోతో", "పరీక్ష వీడియో", "షెడ్యూల్ వార్త"]); // leftovers of an earlier run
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
  await page.fill("input[name=reporter]", "రాము");
  await page.fill("input[name=place]", "భద్రాచలం");
  await page.setInputFiles("input[name=image]", "/tmp/photo.png");
  await page.click("text=Main headline"); // tap the place on the page picture
  await page.click("text=Post article");
  await page.waitForURL(`${B}/admin/news`);

  // A wrong link is refused, a real one is accepted
  await page.click("text=+ New article");
  await page.fill("input[name=title]", "పరీక్ష వీడియో");
  await page.fill("input[name=youtube]", "https://example.com/abc");
  assert(await page.isVisible("text=Not a YouTube link yet."));
  await page.fill("input[name=youtube]", "https://youtube.com/shorts/dQw4w9WgXcQ?feature=share");
  await page.click("text=Top stories");
  await page.click("text=BREAKING NEWS ticker");
  await page.click("text=Post article");
  await page.waitForURL(`${B}/admin/news`);

  const { data: rows } = await svc.from("articles").select("*").order("id");
  const photo = rows.find((r) => r.title === "పరీక్ష వార్త ఫోటోతో");
  const video = rows.find((r) => r.title === "పరీక్ష వీడియో");
  assert.equal(video.youtube_id, "dQw4w9WgXcQ");
  assert.match(photo.image_path, /\.webp$/);
  assert.equal(photo.slot, "lead"); assert.equal(video.slot, "top"); assert(video.breaking && !photo.breaking);
  const { data: img } = await anon.storage.from("news").download(photo.image_path);
  assert(img.size < 500_000, `photo shrunk: ${img.size}`);

  // Public pages
  await page.goto(`${B}/`);
  // The main headline stays the chosen story even though the video is newer.
  assert.equal(await page.textContent(".lead > .card-n.big h3"), photo.title);
  assert(await page.isVisible(`.lead .side >> text=${video.title}`));
  assert(await page.isVisible(`.ticker >> text=${video.title}`));
  await page.goto(`${B}/news/${video.id}`);
  assert.equal(await page.getAttribute(".yt iframe", "src"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  await page.goto(`${B}/news/${photo.id}`);
  assert.equal(await page.locator(".story > p:not(.byline):not(.dek)").count(), 2);
  assert(await page.isVisible(".byline >> text=రాము"));
  assert(await page.isVisible(".byline >> text=భద్రాచలం"));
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

  // Toolbar marks, schedule for later, draft, preview
  await page.goto(`${B}/admin/news/new`);
  await page.fill("input[name=title]", "షెడ్యూల్ వార్త");
  await page.click("textarea[name=body]");
  await page.click("button[title=Subheading]");
  await page.keyboard.type("ఉపశీర్షిక");
  await page.keyboard.press("Control+End");
  await page.keyboard.type("ఒక కోట్");
  await page.$eval("textarea[name=body]", (t) => t.setSelectionRange(t.value.indexOf("ఒక కోట్"), t.value.length));
  await page.click("button[title=Quote]"); // marks the selected line as a quote
  await page.keyboard.press("Control+End");
  await page.fill("textarea[name=body]", (await page.inputValue("textarea[name=body]")) + "- ఒకటి\n- రెండు");
  assert.match(await page.inputValue("textarea[name=body]"), /^## ఉపశీర్షిక\n\n> ఒక కోట్/);
  await page.click("text=Preview");
  assert(await page.isVisible("[role=dialog] h2.sub >> text=ఉపశీర్షిక"));
  assert.equal(await page.locator("[role=dialog] .story li").count(), 2);
  await page.click("[role=dialog] >> text=Close");
  await page.click("text=Schedule for later");
  await page.fill("input[name=publish_at]", new Date(Date.now() + 7200e3 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  await page.click("button:has-text('Schedule')");
  await page.waitForURL(`${B}/admin/news`);
  assert(await page.isVisible("li:has-text('షెడ్యూల్ వార్త') >> text=Scheduled"));
  const { data: sched } = await svc.from("articles").select("*").eq("title", "షెడ్యూల్ వార్త").single();
  assert(new Date(sched.publish_at) > new Date(Date.now() + 7000e3), "saved in the future");
  assert.equal((await page.goto(`${B}/news/${sched.id}`)).status(), 404, "scheduled story hidden");
  assert.equal((await anon.from("articles").select("id").eq("id", sched.id)).data.length, 0);
  await svc.from("articles").update({ publish_at: new Date(Date.now() - 1000).toISOString() }).eq("id", sched.id); // time passes
  await page.goto(`${B}/news/${sched.id}`);
  assert(await page.isVisible("h2.sub >> text=ఉపశీర్షిక"));
  assert(await page.isVisible("blockquote >> text=ఒక కోట్"));
  await page.goto(`${B}/admin/news/${sched.id}`);
  await page.click("text=Save as draft");
  await page.click("button:has-text('Save draft')");
  await page.waitForURL(`${B}/admin/news`);
  assert(await page.isVisible("li:has-text('షెడ్యూల్ వార్త') >> text=Draft (hidden)"));
  assert.equal((await page.goto(`${B}/news/${sched.id}`)).status(), 404, "draft hidden");
  await svc.from("articles").delete().eq("id", sched.id);

  // E-paper still reachable
  assert((await page.goto(`${B}/epaper`)).ok());
  console.log("news e2e: all passed");
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
