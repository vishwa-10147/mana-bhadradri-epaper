// Runs on each Vercel build: creates the tables from supabase/schema.sql the first time,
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
  const { rows } = await client.query("select to_regclass('public.admins') is not null as ready");
  if (rows[0].ready) {
    console.log("setup-db: tables already exist");
  } else {
    await client.query("begin");
    await client.query(readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8"));
    await client.query("commit");
    console.log("setup-db: created tables");
  }
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error("setup-db: failed, run supabase/schema.sql in the SQL editor instead:", e.message);
} finally {
  await client.end().catch(() => {});
}
