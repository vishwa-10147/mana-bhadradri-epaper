# మన భద్రాద్రి news site and e-paper

A Telugu news portal for మన భద్రాద్రి (Mana Bhadradri): home page with top stories, latest news, videos and a block per section;
section pages (`/category/<slug>`), `/latest`, `/videos` and article pages (`/news/<id>`) where YouTube videos play.
Admins post articles at `/admin/news`. The form starts with a picture of the home page: tap where the story goes
(main headline, top stories, or only its section) and whether it scrolls in the breaking-news ticker. Then: headline, section,
reporter, place, the story with a small formatting toolbar (bold, heading, quote, list, video inside the story),
a photo with caption (shrunk in the browser), a YouTube link, and "publish now / schedule for later / save as draft", with a preview.

The e-paper lives at `/epaper`: readers open today's paper (Indian time), pick an edition and a date,
flip pages with thumbnails, zoom, download the PDF, and clip an article to share on WhatsApp, Facebook or X.
Admins log in at `/admin` to upload a day's PDF, publish or unpublish it, replace it or delete it.

Next.js 16 + Supabase (database, login, private file storage). UI is in Telugu.

## Set up (one time)

1. **Supabase**: create a free project at https://supabase.com.
   - Authentication → Sign In / Providers: turn **off** "Allow new users to sign up".
   - SQL editor: paste and run `supabase/schema.sql` (tables, security rules, the private `epaper` bucket, editions),
     then `supabase/news.sql` (articles and the public `news` photo bucket) and `supabase/news-v2.sql` (home page places, byline, scheduling).
     On Vercel with the Supabase integration connected, the build does this for you: each file runs once, the first time its table is missing (`scripts/setup-db.mjs`).
   - Authentication → Users → Add user (your admin email + password), then in the SQL editor:
     ```sql
     insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
     ```
2. **Settings**: copy `.env.example` to `.env.local` and fill in the URL and publishable key
   (Supabase → Project Settings → API Keys).
3. **Run**: `npm install`, then `npm run dev` and open http://localhost:3000. Upload a paper at http://localhost:3000/admin.

## Change things

| What | Where |
|------|-------|
| Paper name, tagline, news sections (menu), fallback ticker lines | `site.config.ts` |
| Logo | `public/logo.webp` (tab icon: `app/icon.png`) |
| Editions | `editions` table in Supabase (Table editor) |
| Colours | top of `app/globals.css` |


## How it works

- `/epaper` opens today's paper for the first edition, or the latest one if today's isn't published yet.
- `/<edition>/<date>/<page>`: the reader. Page images are private files served through signed links that expire after an hour.
- `/api/pdf/<edition>/<date>`: PDF download, a 5-minute signed link, published issues only.
- A clip is its own link, `/clip/<edition>/<date>/<page>/<x,y,w,h>`: the image is cut from the page on request,
  so readers never write anything to the database or storage. Unpublishing an issue makes its clips stop working (within an hour, CDN cache).
- Uploads are converted to page images in the admin's browser (PDF.js), so no server-side PDF tools are needed.
- Drafts are private: database and storage rules (row level security) only let the public see published issues.

## Tests

- `npm test`: small unit tests (clip box checks, Indian-time date, YouTube link reading).
- `tests/admin.e2e.cjs`, `tests/reader.e2e.cjs` and `tests/news.e2e.cjs`: full browser tests against a local Supabase
  (`npx supabase start`, apply `supabase/schema.sql`, `news.sql` and `news-v2.sql`, create `admin@example.com` (admin) and `reader@example.com`, password `testpass123`).
  See the comments at the top of each file.
