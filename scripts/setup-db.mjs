// Runs on each Vercel build: creates the tables from supabase/*.sql the first time,
// using the database URL the Vercel Supabase integration adds. Never fails the build.
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url) {
  console.log("setup-db: no POSTGRES_URL_NON_POOLING, skipping");
  process.exit(0);
}

// shortcut: Supabase's cert isn't in Node's CA list, so the chain isn't verified; pin Supabase's CA if this matters.
const u = new URL(url);
u.searchParams.delete("sslmode"); // else pg forces full cert checks, overriding the ssl option below
const client = new pg.Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  // Each file runs once, in order, the first time the thing it creates is missing.
  const steps = [
    ["schema.sql", "select to_regclass('public.admins') is not null"],
    ["news.sql", "select to_regclass('public.articles') is not null"],
    ["news-v2.sql", "select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'articles' and column_name = 'slot')"],
  ];
  for (const [file, check] of steps) {
    const { rows } = await client.query(`${check} as ready`);
    if (rows[0].ready) {
      console.log(`setup-db: ${file} already applied`);
      continue;
    }
    await client.query("begin");
    await client.query(readFileSync(new URL(`../supabase/${file}`, import.meta.url), "utf8"));
    await client.query("commit");
    console.log(`setup-db: applied ${file}`);
  }
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error("setup-db: failed, run the supabase/*.sql files in the SQL editor instead:", e.message);
} finally {
  await client.end().catch(() => {});
}
