-- News portal: articles and YouTube videos. Needs schema.sql first (admins, is_admin()).
-- The Vercel build applies this once, when public.articles doesn't exist yet (scripts/setup-db.mjs).

create table public.articles (
  id serial primary key,
  title text not null check (length(title) between 3 and 300),
  summary text,                       -- one or two lines under the title
  body text,                          -- plain text, blank line between paragraphs
  category text not null check (category ~ '^[a-z-]+$'), -- slug from site.config.ts
  image_path text,                    -- file in the public 'news' bucket
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'), -- the video plays on the article page
  featured boolean not null default false, -- top story on the home page
  breaking boolean not null default false, -- shown in the yellow ticker
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_latest on public.articles (created_at desc) where published;
create index articles_category on public.articles (category, created_at desc) where published;

alter table public.articles enable row level security;
create policy "anyone reads published articles" on public.articles for select using (published);
create policy "admins manage articles" on public.articles for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- News photos are public anyway, so this bucket is public (plain links, cached by browsers). WebP only, 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news', 'news', true, 5242880, array['image/webp']);

create policy "admins manage news photos" on storage.objects for all to authenticated
  using (bucket_id = 'news' and (select public.is_admin()))
  with check (bucket_id = 'news' and (select public.is_admin()));
