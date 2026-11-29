# Dr. Mohamed Atef — Website

Bilingual (Arabic `/ar` · English `/en`) static website for **Dr. Mohamed Atef**, Consultant of General & Laparoscopic Surgery.
Next.js 16 (App Router) · TypeScript strict · Tailwind CSS v4 · Framer Motion · `output: 'export'`.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000/ar/
npm run build      # static site → ./out  (+ postbuild prefetch fix)
npm start          # preview ./out locally
```

## Content status

**Verified from public sources** — name *Dr. Mohamed Atef ElKordy*, title from his logo
(*Colon Surgery Consultant — استشاري جراحة أمراض القولون والمستقيم والشرج*), Assistant Professor of Surgical
Oncology at the National Cancer Institute – Cairo University, MD Surgical Oncology (Cairo University),
RCS / ESSO / Egyptian Society memberships, Maadi clinic addresses, clinic phone 01021228989 (Vezeeta & Dalili listings).

**Still to confirm / replace before going live:**

| What | Where |
| --- | --- |
| Domain (canonical, hreflang, sitemap, JSON-LD) | `.env` → `NEXT_PUBLIC_SITE_URL` (see `.env.example`) |
| Instagram & TikTok profile links (placeholders), email, YouTube | `src/config/site.ts` |
| Which clinic address is current, working hours, map coordinates | `src/data/clinics.ts` |
| Statistics (sample numbers) and any years for the timeline | `src/data/doctor.ts` |
| Patient reviews (sample — publish only genuine, consented reviews) | `src/data/reviews.ts` |
| YouTube IDs for every video | `src/data/videos.ts` → `youtubeId` |
| Doctor photos (hero 2560×1080 + mobile 828×1300, portrait 4:5) | `public/images/doctor/` |
| Procedure / service / article / video images | `public/images/{procedures,services,articles,videos}/` |

The bundled photos are free Unsplash stock images used as stand-ins.

Brand assets: `public/images/brand/` (cropped from `DR Mohamed Atef LOGO1.png`). The footer credit badge
(Transition → https://transitioneg.com/) is configured in `src/config/site.ts` → `credit`.
The original large logo files in `public/images/` (`logo-01.png` 640 KB, `DR Mohamed Atef LOGO1.png`) are not
referenced by the site and can be moved out of `public/` so they are not uploaded.

## Brand palette

Defined once in `src/app/globals.css` (`@theme`):

- **Primary** `gold` `#ffb701` — CTAs, active / selected states, badges, highlights (always with `ink` text for AA contrast)
- **Secondary** `silver` `#c6c6c4` — card borders, secondary buttons, tags, muted section surfaces (`paper` is a silver tint)
- **Neutrals** `ink` `#111827`, `ink-800` `#1f2937`, white

## Structure

```
src/
  app/[lang]/…            pages (home, about, services, reviews, videos, articles/[slug], contact)
  app/(root)/             "/" → /ar/ redirect page
  app/global-not-found.tsx, sitemap.ts, robots.ts, manifest.ts
  components/shared/      UnifiedHero, CtaBanner, FloatingActions, VideoFacade, Navbar, Footer, Accordion…
  components/sections/    page sections (home/, about/, services/, contact/, articles/…)
  data/                   typed bilingual content (ready to move to Supabase)
  dictionaries/           ar.ts / en.ts UI copy
  lib/                    routes, SEO metadata, JSON-LD schema builders
```

## CMS & dashboard (`/admin`, Supabase)

Every text, image, video, link and contact detail can be edited at **`/admin/`** (Arabic, RTL) — no code.
The site stays a 100% static export: the dashboard and the live content run in the browser with
`@supabase/supabase-js`, protected by Row Level Security.

### One-time setup

1. Create a Supabase project → **SQL Editor** → run [`supabase/schema.sql`](supabase/schema.sql)
   (tables, RLS, the `images` / `videos` buckets, `cms_bundle()` and the initial `site_globals` + menu rows).
2. **Authentication → Users → Add user** (the doctor's e-mail + password), then allow that e-mail to write:
   `insert into public.admin_users (email) values ('doctor@example.com');`
3. **Authentication → Sign In / Providers** → turn off *Allow new users to sign up*.
4. Copy `.env.example` → `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (Project Settings → API). Never use the `service_role` key.
5. `npm run build`, upload `out/`, open `/admin/`, sign in and press **«استيراد المحتوى الحالي»** once — it copies the
   current website content into the empty tables so the doctor edits it instead of starting from scratch.

### How content reaches visitors

- **Instant first paint:** every page is rendered from the built-in content (`src/data`, dictionaries) — or from the
  CMS snapshot taken at build time (below) — so nothing waits for the network.
- **Live hydration:** after load, the site fetches all public content in **one** request (`rpc('cms_bundle')`,
  supabase-js loaded lazily) and the sections re-render with it. Edits are visible on the next page load.
- **Build snapshot (SEO):** when Supabase is configured, `npm run build` first runs `scripts/cms-snapshot.mjs`, which
  saves the CMS into `src/data/cms-snapshot.json` + `cms-articles.json`. The exported HTML then already contains the
  latest edits, and every CMS article gets its own pre-rendered page and sitemap entry. Rebuild + re-upload from time
  to time to refresh it (`npm run cms:clear` empties the snapshot).
- **New articles between builds:** `.htaccess` serves `/<lang>/articles/view/` for any article without a folder; that
  page reads the slug from the address and loads the article from Supabase.
- An empty field (or an empty table) falls back to the built-in content.

### Where things live

| | |
| --- | --- |
| Schema, RLS, buckets | `supabase/schema.sql` |
| Supabase client / typed CRUD + Storage helpers | `src/lib/supabase/{client,cms,public,types}.ts` |
| Live layer (provider, hooks, mappers) | `src/lib/cms/` (`CmsProvider`, `hooks`, `live`, `views`, `LiveText`) |
| Editable page copy registry (section keys, fields, defaults) | `src/lib/cms/sections.ts` |
| Dashboard (8 modules) | `src/app/admin/`, `src/components/admin/` |
| Uploaders | `src/components/admin/media/ImageUploader.tsx`, `VideoWithThumbnailUploader.tsx` |

Free Supabase projects limit one upload to 50 MB — long films are better linked from YouTube (each video accepts an
uploaded file **or** a YouTube link, plus its mandatory thumbnail).

## Deploying to Hostinger

1. `npm run build`
2. Upload the **contents** of `./out` (including the hidden `.htaccess`) to `public_html/`.

`.htaccess` handles HTTPS, the `/` → `/ar/` 301, trailing slashes, the 404 page, compression and caching, the
article fallback for CMS articles published after the last build, and `noindex` headers for `/admin/`.

> `scripts/fix-segment-prefetch.mjs` runs automatically after `next build`. It works around a Next.js 16.4 static-export
> mismatch in segment-prefetch file names; it is a no-op once Next.js fixes it.
