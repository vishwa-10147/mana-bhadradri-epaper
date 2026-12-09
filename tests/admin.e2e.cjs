/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");
const assert = require("assert");
// Needs: local Supabase (npx supabase start) with schema.sql applied, the app on :3000,
// admin@example.com (an admin) and reader@example.com (not an admin), both with password testpass123.
const URL_ = "http://127.0.0.1:54321", KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const anon = createClient(URL_, KEY);
const svc = createClient(URL_, process.env.SUPABASE_SECRET_KEY);
const B = "http://localhost:3000";
const today = new Date().toLocaleDateString("en-CA");

async function makePdf(browser, pages, path) {
  const p = await browser.newPage();
  await p.setContent(Array.from({ length: pages }, (_, i) =>
    `<div style="page-break-after:always;font:80px serif">Page ${i + 1}<br>Test news</div>`).join(""));
  await p.pdf({ path, format: "A4" }); await p.close();
}
async function files(folder) { const { data } = await svc.storage.from("epaper").list(folder); return data.map(f => f.name).sort(); }
async function anonCanRead(folder) { const { data, error } = await anon.storage.from("epaper").download(`${folder}/p1.webp`); return !error && data.size > 0; }
async function issue() { const { data } = await svc.from("issues").select("*").maybeSingle(); return data; }

(async () => {
  const browser = await chromium.launch();
  await makePdf(browser, 3, "/tmp/three.pdf"); await makePdf(browser, 2, "/tmp/two.pdf");
  const page = await browser.newPage();
  page.on("dialog", d => d.accept());
  page.on("pageerror", e => console.log("PAGEERROR", e.message));

  // non-admin is refused
  await page.goto(B + "/admin");
  assert.match(page.url(), /\/admin\/login/);
  await page.fill("input[name=email]", "reader@example.com"); await page.fill("input[name=password]", "testpass123");
  await page.click("button"); await page.locator("p[role=alert]").waitFor();
  assert.ok(await page.getByText("This account is not an admin.").isVisible()); console.log("ok: non-admin refused");
  await page.context().clearCookies();

  // wrong password
  await page.goto(B + "/admin/login");
  await page.fill("input[name=email]", "admin@example.com"); await page.fill("input[name=password]", "nope");
  await page.click("button"); await page.locator("p[role=alert]").waitFor(); console.log("ok: bad password ->", await page.locator("p[role=alert]").innerText());

  // admin login
  await page.fill("input[name=password]", "testpass123"); await page.click("button");
  await page.waitForURL(B + "/admin", { waitUntil: "commit" }); await page.getByText("No issues yet").waitFor(); console.log("ok: admin logged in");

  // upload 3 pages
  await page.click("text=Upload PDF"); await page.waitForURL(/upload/);
  await page.setInputFiles("input[name=pdf]", "/tmp/three.pdf"); await page.click("button:has-text('Upload')");
  await page.waitForURL(B + "/admin", { timeout: 60000, waitUntil: "commit" }); await page.getByText("Draft (private)").waitFor();
  let is = await issue(); assert.equal(is.page_count, 3); assert.equal(is.issue_date, today); assert.equal(is.published, false);
  const f1 = is.folder;
  assert.deepEqual(await files(f1), ["full.pdf", "p1-thumb.webp", "p1.webp", "p2-thumb.webp", "p2.webp", "p3-thumb.webp", "p3.webp"]);
  const { data: pg } = await svc.from("pages").select("width,height,image_path,thumb_path").eq("page_no", 1).single(); assert.equal(pg.width, 2000); assert.equal(pg.image_path, f1 + "/p1.webp"); assert.equal(is.pdf_path, f1 + "/full.pdf"); console.log("ok: uploaded draft", f1, pg);
  assert.equal(await anonCanRead(f1), false); assert.equal((await anon.from("issues").select()).data.length, 0); console.log("ok: draft private to public");

  // view pdf signed link works
  const href = await page.getAttribute("text=View PDF", "href"); assert.equal((await fetch(href)).status, 200); console.log("ok: admin signed PDF link");

  // publish
  await page.click("button:has-text('Publish')"); await page.getByText("Published", { exact: true }).waitFor();
  assert.equal(await anonCanRead(f1), true); assert.equal((await anon.from("pages").select()).data.length, 3); console.log("ok: published readable by public");

  // replace with 2 pages
  await page.click("text=Replace"); await page.waitForURL(/upload\?edition=/);
  assert.equal(await page.inputValue("input[name=date]"), today);
  await page.setInputFiles("input[name=pdf]", "/tmp/two.pdf"); await page.click("button:has-text('Upload')");
  await page.waitForURL(B + "/admin", { timeout: 60000, waitUntil: "commit" }); await page.getByText("Published", { exact: true }).waitFor();
  is = await issue(); assert.equal(is.page_count, 2); assert.notEqual(is.folder, f1); assert.deepEqual(await files(f1), []);
  assert.equal(await anonCanRead(is.folder), true); console.log("ok: replaced, old files removed, still published");

  // unpublish
  await page.click("button:has-text('Unpublish')"); await page.getByText("Draft (private)").waitFor();
  assert.equal(await anonCanRead(is.folder), false); console.log("ok: unpublished private again");

  // anon cannot write
  const { error: we } = await anon.from("issues").update({ published: true }).eq("id", is.id).select().single(); assert.ok(we);
  const { error: ue } = await anon.storage.from("epaper").upload("main/x/y.pdf", new Blob(["x"], { type: "application/pdf" })); assert.ok(ue);
  const { error: re } = await anon.rpc("save_issue", { p_edition: 1, p_date: today, p_folder: "x", p_pages: [[1, 1]] }); assert.ok(re); console.log("ok: public cannot write");

  // delete
  await page.click("button:has-text('Delete')"); await page.getByText("No issues yet").waitFor();
  assert.equal(await issue(), null); assert.deepEqual(await files(is.folder), []); console.log("ok: deleted with files");

  // sign out protects admin again
  await page.click("text=Sign out"); await page.waitForURL(/login/); await page.goto(B + "/admin/upload"); assert.match(page.url(), /login/); console.log("ok: sign out");
  await browser.close();
})().catch(e => { console.error("FAIL", e); process.exit(1); });
