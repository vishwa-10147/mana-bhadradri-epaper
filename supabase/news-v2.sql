-- News posting, version 2. Applied once by the build (scripts/setup-db.mjs) when articles.slot is missing.

-- Where a story shows on the home page, picked by the admin on a picture of the page:
-- 'lead' = main headline, 'top' = top stories beside it, 'section' = only in its section block.
alter table public.articles add column slot text not null default 'section'
  check (slot in ('lead', 'top', 'section'));
update public.articles set slot = 'top' where featured;
-- articles.featured is no longer used (kept so the old version keeps working during the deploy).

-- Byline, dateline and photo caption.
alter table public.articles add column reporter text, add column place text, add column image_caption text;

-- Scheduled stories: readers see a story only once publish_at has passed. Lists sort by it.
alter table public.articles add column publish_at timestamptz not null default now();
update public.articles set publish_at = created_at;

drop policy "anyone reads published articles" on public.articles;
create policy "anyone reads published articles" on public.articles for select
  using (published and publish_at <= now());

drop index public.articles_latest, public.articles_category;
create index articles_latest on public.articles (publish_at desc) where published;
create index articles_category on public.articles (category, publish_at desc) where published;
create index articles_slot on public.articles (slot, publish_at desc) where published;
