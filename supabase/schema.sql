-- E-paper schema (matches guide v2, section 6). Run once in the Supabase SQL editor.
-- No clips tables: a clip is its URL (page + crop box) and is cropped on request, so readers never write anything.
-- Everything lives in one PRIVATE bucket. Readers can only read files of published
-- issues (via signed URLs), so an unpublished upload is never reachable from outside.

-- Admins: who may use /admin. Add a row per admin (see README).
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security; -- no policies: only the SQL editor can change it

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create table public.editions (
  id serial primary key,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'), -- 'main', 'hyderabad'
  name text not null                                       -- 'Main Edition'
);
-- GUESS: placeholder editions. Change names here or later in the Table editor.
insert into public.editions (slug, name) values
  ('main', 'ప్రధాన సంచిక'), ('bhadradri', 'భద్రాద్రి కొత్తగూడెం'), ('khammam', 'ఖమ్మం');

create table public.issues (
  id serial primary key,
  edition_id int not null references public.editions on delete cascade,
  issue_date date not null,
  folder text not null,    -- storage folder of this upload: <edition>/<date>/<upload id>
  pdf_path text not null,  -- <folder>/full.pdf  (paths, not URLs: readers get signed links)
  page_count int not null check (page_count > 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (edition_id, issue_date)
);

create table public.pages (
  id serial primary key,
  issue_id int not null references public.issues on delete cascade,
  page_no int not null,
  image_path text not null,  -- <folder>/p<page_no>.webp, 2000px wide
  thumb_path text not null,  -- <folder>/p<page_no>-thumb.webp, 200px wide
  width int not null,
  height int not null,
  unique (issue_id, page_no)
);

alter table public.editions enable row level security;
alter table public.issues enable row level security;
alter table public.pages enable row level security;

create policy "anyone reads editions" on public.editions for select using (true);
create policy "admins manage editions" on public.editions for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "anyone reads published issues" on public.issues for select using (published);
create policy "admins manage issues" on public.issues for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "anyone reads pages of published issues" on public.pages for select
  using (exists (select 1 from public.issues i where i.id = issue_id and i.published));
create policy "admins manage pages" on public.pages for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Create or replace the issue for one edition + date in a single transaction.
-- p_pages is [[width, height], ...] in page order. Returns the old folder (to delete) on replace.
create function public.save_issue(p_edition int, p_date date, p_folder text, p_pages jsonb)
returns text language plpgsql security invoker set search_path = ''
as $$
declare
  v_id int;
  v_old text;
begin
  if not public.is_admin() then raise exception 'not an admin'; end if;
  if jsonb_array_length(p_pages) = 0 then raise exception 'no pages'; end if;

  select id, folder into v_id, v_old from public.issues
    where edition_id = p_edition and issue_date = p_date for update;

  if v_id is null then
    insert into public.issues (edition_id, issue_date, folder, pdf_path, page_count)
      values (p_edition, p_date, p_folder, p_folder || '/full.pdf', jsonb_array_length(p_pages)) returning id into v_id;
  else  -- replace keeps the published flag
    update public.issues set folder = p_folder, pdf_path = p_folder || '/full.pdf', page_count = jsonb_array_length(p_pages), updated_at = now()
      where id = v_id;
    delete from public.pages where issue_id = v_id;
  end if;

  insert into public.pages (issue_id, page_no, image_path, thumb_path, width, height)
    select v_id, n, p_folder || '/p' || n || '.webp', p_folder || '/p' || n || '-thumb.webp', (p->>0)::int, (p->>1)::int
    from jsonb_array_elements(p_pages) with ordinality as t(p, n);
  return v_old;
end $$;

-- Storage: one private bucket, 100 MB per file, PDFs and WebP only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('epaper', 'epaper', false, 104857600, array['application/pdf', 'image/webp']);

create policy "admins manage epaper files" on storage.objects for all to authenticated
  using (bucket_id = 'epaper' and (select public.is_admin()))
  with check (bucket_id = 'epaper' and (select public.is_admin()));

create policy "anyone reads files of published issues" on storage.objects for select
  using (bucket_id = 'epaper' and exists (
    select 1 from public.issues i where i.published and storage.objects.name like i.folder || '/%'));
