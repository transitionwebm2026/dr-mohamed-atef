
-- ════════════════════════════════════════════════════════════════════════════
--  Dr. Mohamed Atef ElKordy — Supabase CMS schema
--  Run the whole file once in Supabase → SQL Editor → "Run". It is idempotent:
--  running it again keeps your data and only (re)creates missing objects/policies.
--
--  After running it:
--    1. Authentication → Users → "Add user" → create the doctor's e-mail + password.
--    2. Put that e-mail in the INSERT at the bottom of this file (section 9) and run that line.
--    3. Authentication → Sign In / Providers → turn OFF "Allow new users to sign up".
--    4. Copy Project URL + anon (publishable) key into .env.local (see .env.example).
--    5. Open /admin, sign in, and press "استيراد المحتوى الحالي" once to load the current
--       website content into the tables.
-- ════════════════════════════════════════════════════════════════════════════

-- ─── 0. Helpers ────────────────────────────────────────────────────────────

create extension if not exists pgcrypto;

-- Keeps updated_at current on every UPDATE
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── 1. Admin allow-list ───────────────────────────────────────────────────
-- Only e-mails listed here can write. Being "authenticated" is not enough on its own,
-- so a stranger who manages to create an account still cannot edit the site.

create table if not exists public.admin_users (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
-- No policies on purpose: the table is only read through is_admin() below.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ─── 2. Navigation (navbar + footer columns) ───────────────────────────────

create table if not exists public.site_navigation (
  id         uuid primary key default gen_random_uuid(),
  location   text not null check (location in ('navbar', 'footer_quick', 'footer_services')),
  label_ar   text not null default '',
  label_en   text not null default '',
  -- Internal links are locale-free ("/services/#colorectal-surgery") — the site adds /ar or /en.
  -- External links start with http(s)://
  href       text not null default '/',
  image_url  text not null default '',   -- navbar menu preview photo (empty = built-in photo)
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projects created before the menu photos existed
alter table public.site_navigation add column if not exists image_url text not null default '';

create index if not exists site_navigation_location_idx on public.site_navigation (location, sort_order);

-- ─── 3. Global settings (single row, id = 1) ───────────────────────────────

create table if not exists public.site_globals (
  id int primary key default 1 check (id = 1),

  -- Branding
  site_name_ar        text not null default '',
  site_name_en        text not null default '',
  site_tagline_ar     text not null default '',   -- line under the name in the navbar
  site_tagline_en     text not null default '',
  logo_light_url      text not null default '',   -- header (navbar) logo mark
  logo_dark_url       text not null default '',   -- footer logo
  navbar_cta_text_ar  text not null default '',
  navbar_cta_text_en  text not null default '',
  navbar_cta_link     text not null default '/contact/#booking',

  -- Footer
  footer_bio_ar        text not null default '',
  footer_bio_en        text not null default '',
  copyright_ar         text not null default '',
  copyright_en         text not null default '',
  footer_disclaimer_ar text not null default '',
  footer_disclaimer_en text not null default '',

  -- Contact & clinics
  primary_phone           text not null default '',
  secondary_phone         text not null default '',
  whatsapp_number         text not null default '',   -- international, digits only: 2010…
  whatsapp_default_msg_ar text not null default '',
  whatsapp_default_msg_en text not null default '',
  email                   text not null default '',
  -- [{ name_ar, name_en, address_ar, address_en, working_hours_ar, working_hours_en,
  --    map_embed_url, directions_url, phone }]
  clinics jsonb not null default '[]'::jsonb check (jsonb_typeof(clinics) = 'array'),

  -- Social media (empty = hidden on the site)
  facebook_url  text not null default '',
  instagram_url text not null default '',
  youtube_url   text not null default '',
  tiktok_url    text not null default '',
  linkedin_url  text not null default '',

  -- Impact counters (Home stats band + About page)
  stat_1_value    int not null default 0 check (stat_1_value >= 0),
  stat_1_label_ar text not null default '',
  stat_1_label_en text not null default '',
  stat_2_value    int not null default 0 check (stat_2_value >= 0),
  stat_2_label_ar text not null default '',
  stat_2_label_en text not null default '',
  stat_3_value    int not null default 0 check (stat_3_value >= 0),
  stat_3_label_ar text not null default '',
  stat_3_label_en text not null default '',

  updated_at timestamptz not null default now()
);

-- ─── 4. Page copy: heroes, section headings, lists, CTA banners ────────────
-- One row per section_key (hero_home, home_intro, about_doctor_word, cta_contact …).
-- Empty fields fall back to the text built into the website.

create table if not exists public.page_sections (
  id               uuid primary key default gen_random_uuid(),
  section_key      text not null unique,
  title_ar         text not null default '',
  title_en         text not null default '',
  subtitle_ar      text not null default '',
  subtitle_en      text not null default '',
  body_ar          text not null default '',
  body_en          text not null default '',
  cta_primary_ar   text not null default '',
  cta_primary_en   text not null default '',
  cta_secondary_ar text not null default '',
  cta_secondary_en text not null default '',
  image_url        text not null default '',
  -- Lists & extras, e.g. { "items": [{ "title_ar": "…", "title_en": "…" }], "video_url": "…" }
  extra_json       jsonb not null default '{}'::jsonb check (jsonb_typeof(extra_json) = 'object'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ─── 5. Services: department → sub-specialty → procedure ───────────────────

create table if not exists public.services (
  id               uuid primary key default gen_random_uuid(),
  parent_id        uuid references public.services (id) on delete cascade,
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_ar         text not null default '',
  title_en         text not null default '',
  short_desc_ar    text not null default '',
  short_desc_en    text not null default '',
  full_desc_ar     text not null default '',
  full_desc_en     text not null default '',
  image_url        text not null default '',
  -- Department: { icon, highlights_ar[], highlights_en[], tags_ar[], tags_en[] }
  -- Procedure:  { stay_ar, stay_en, recovery_ar, recovery_en }
  extra_json       jsonb not null default '{}'::jsonb check (jsonb_typeof(extra_json) = 'object'),
  is_featured_home boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists services_parent_idx on public.services (parent_id, sort_order);

-- ─── 6. Videos (every video has a mandatory thumbnail) ─────────────────────

create table if not exists public.videos (
  id               uuid primary key default gen_random_uuid(),
  title_ar         text not null default '',
  title_en         text not null default '',
  topic_ar         text not null default '',   -- small tag on the card
  topic_en         text not null default '',
  video_file_url   text not null default '',   -- MP4/WebM uploaded from the laptop
  youtube_url      text not null default '',   -- optional alternative to an uploaded file
  thumbnail_url    text not null check (thumbnail_url <> ''),
  orientation      text not null default 'vertical' check (orientation in ('vertical', 'horizontal')),
  duration         text not null default '',   -- "0:58"
  department       text not null default '',   -- slug of a top-level service (filter on /videos/)
  is_featured_home boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists videos_order_idx on public.videos (sort_order);

-- ─── 7. Articles ───────────────────────────────────────────────────────────

create table if not exists public.articles (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  department       text not null default '',   -- slug of a top-level service (filter on /articles/)
  category_ar      text not null default '',   -- optional label override (defaults to the department name)
  category_en      text not null default '',
  title_ar         text not null default '',
  title_en         text not null default '',
  excerpt_ar       text not null default '',
  excerpt_en       text not null default '',
  -- Body: paragraphs separated by a blank line; a line starting with "## " starts a new section
  content_ar       text not null default '',
  content_en       text not null default '',
  takeaways_ar     text not null default '',   -- one key point per line
  takeaways_en     text not null default '',
  cover_image_url  text not null default '',
  read_time        int not null default 5 check (read_time > 0),
  is_hero_featured boolean not null default false,
  is_home_featured boolean not null default false,
  published_at     date not null default current_date,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists articles_published_idx on public.articles (published_at desc);

-- ─── 8. Reviews & FAQs ─────────────────────────────────────────────────────

create table if not exists public.reviews (
  id               uuid primary key default gen_random_uuid(),
  patient_name_ar  text not null default '',
  patient_name_en  text not null default '',
  procedure_ar     text not null default '',
  procedure_en     text not null default '',
  rating           int not null default 5 check (rating between 1 and 5),
  review_ar        text not null default '',
  review_en        text not null default '',
  is_featured_home boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists reviews_order_idx on public.reviews (sort_order);

create table if not exists public.faqs (
  id               uuid primary key default gen_random_uuid(),
  question_ar      text not null default '',
  question_en      text not null default '',
  answer_ar        text not null default '',
  answer_en        text not null default '',
  show_on_home     boolean not null default false,
  show_on_services boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists faqs_order_idx on public.faqs (sort_order);

-- ─── updated_at triggers ───────────────────────────────────────────────────

do $$
declare
  t text;
begin
  foreach t in array array['site_navigation', 'site_globals', 'page_sections', 'services', 'videos', 'articles', 'reviews', 'faqs']
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.touch_updated_at()',
      t || '_touch', t
    );
  end loop;
end;
$$;

-- ─── Row Level Security: everyone reads, only admins write ─────────────────

do $$
declare
  t text;
begin
  foreach t in array array['site_navigation', 'site_globals', 'page_sections', 'services', 'videos', 'articles', 'reviews', 'faqs']
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);

    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);

    execute format('drop policy if exists "admin insert" on public.%I', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check (public.is_admin())', t);

    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format(
      'create policy "admin update" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      t
    );

    execute format('drop policy if exists "admin delete" on public.%I', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end;
$$;

-- ─── Public bundle: everything the website shows, in ONE request ───────────
-- Article bodies are left out (each article page fetches its own).
-- security invoker → runs with the caller's rights, so RLS above still applies.

create or replace function public.cms_bundle()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'globals',    (select to_jsonb(g) from public.site_globals g where g.id = 1),
    'navigation', coalesce((select jsonb_agg(to_jsonb(n) order by n.location, n.sort_order) from public.site_navigation n), '[]'::jsonb),
    'sections',   coalesce((select jsonb_agg(to_jsonb(s)) from public.page_sections s), '[]'::jsonb),
    'services',   coalesce((select jsonb_agg(to_jsonb(v) order by v.sort_order, v.created_at) from public.services v), '[]'::jsonb),
    'videos',     coalesce((select jsonb_agg(to_jsonb(v) order by v.sort_order, v.created_at) from public.videos v), '[]'::jsonb),
    'articles',   coalesce((
                    select jsonb_agg(to_jsonb(a) - 'content_ar' - 'content_en' order by a.published_at desc, a.created_at desc)
                    from public.articles a
                  ), '[]'::jsonb),
    'reviews',    coalesce((select jsonb_agg(to_jsonb(r) order by r.sort_order, r.created_at) from public.reviews r), '[]'::jsonb),
    'faqs',       coalesce((select jsonb_agg(to_jsonb(f) order by f.sort_order, f.created_at) from public.faqs f), '[]'::jsonb)
  );
$$;

grant execute on function public.cms_bundle() to anon, authenticated;

-- ─── Storage buckets (public read, admin write) ────────────────────────────
-- Free Supabase projects cap a single upload at 50 MB (Storage → Settings). Raise both the
-- project limit and the videos bucket limit below on a paid plan if you need longer films.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('videos', 'videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cms media public read" on storage.objects;
create policy "cms media public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('images', 'videos'));

drop policy if exists "cms media admin insert" on storage.objects;
create policy "cms media admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('images', 'videos') and public.is_admin());

drop policy if exists "cms media admin update" on storage.objects;
create policy "cms media admin update" on storage.objects
  for update to authenticated
  using (bucket_id in ('images', 'videos') and public.is_admin())
  with check (bucket_id in ('images', 'videos') and public.is_admin());

drop policy if exists "cms media admin delete" on storage.objects;
create policy "cms media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('images', 'videos') and public.is_admin());

-- ─── Seed: global settings (current website values) ────────────────────────
-- "on conflict do nothing" — never overwrites what the doctor has already edited.

insert into public.site_globals (
  id,
  site_name_ar, site_name_en, site_tagline_ar, site_tagline_en,
  logo_light_url, logo_dark_url,
  navbar_cta_text_ar, navbar_cta_text_en, navbar_cta_link,
  footer_bio_ar, footer_bio_en, copyright_ar, copyright_en, footer_disclaimer_ar, footer_disclaimer_en,
  primary_phone, secondary_phone, whatsapp_number, whatsapp_default_msg_ar, whatsapp_default_msg_en, email,
  clinics,
  facebook_url, instagram_url, youtube_url, tiktok_url, linkedin_url,
  stat_1_value, stat_1_label_ar, stat_1_label_en,
  stat_2_value, stat_2_label_ar, stat_2_label_en,
  stat_3_value, stat_3_label_ar, stat_3_label_en
)
values (
  1,
  'د. محمد عاطف الكردي', 'Dr. Mohamed Atef ElKordy',
  'استشاري جراحة القولون والمستقيم والشرج', 'Colon & Rectal Surgery Consultant',
  '/images/brand/logo-mark.webp', '/images/brand/logo-full.webp',
  'احجز استشارة', 'Book Consultation', '/contact/#booking',
  'رعاية جراحية متكاملة في أمراض القولون والمستقيم والشرج والأورام، تجمع بين الخبرة الأكاديمية والدقة الجراحية والاهتمام الإنساني بكل مريض.',
  'Complete surgical care for colon, rectal, anal and cancer conditions — combining academic expertise, surgical precision and genuine human attention for every patient.',
  'جميع الحقوق محفوظة', 'All rights reserved',
  'المعلومات المنشورة على هذا الموقع لأغراض توعوية ولا تغني عن الاستشارة الطبية المباشرة.',
  'Information on this website is for educational purposes and does not replace a direct medical consultation.',
  '010 2122 8989', '', '201021228989',
  'مرحبًا د. محمد عاطف الكردي، أرغب في حجز استشارة والاستفسار عن حالتي.',
  'Hello Dr. Mohamed Atef ElKordy, I would like to book a consultation and ask about my condition.',
  '',
  '[
    {
      "name_ar": "عيادة المعادي — شارع اللاسلكي",
      "name_en": "Maadi Clinic — El Laselki St.",
      "address_ar": "شارع اللاسلكي، بجوار ميدان مؤمن، المعادي، القاهرة",
      "address_en": "El Laselki St., next to Momen Square, Maadi, Cairo",
      "working_hours_ar": "بالحجز المسبق — تواصل معنا لتحديد الموعد",
      "working_hours_en": "By appointment — contact us to schedule",
      "map_embed_url": "https://www.google.com/maps?q=%D8%B4%D8%A7%D8%B1%D8%B9%20%D8%A7%D9%84%D9%84%D8%A7%D8%B3%D9%84%D9%83%D9%8A%20%D9%85%D9%8A%D8%AF%D8%A7%D9%86%20%D9%85%D8%A4%D9%85%D9%86%20%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D8%AF%D9%8A%20%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9&z=15&output=embed",
      "directions_url": "",
      "phone": ""
    },
    {
      "name_ar": "عيادة المعراج — خلف كارفور المعادي",
      "name_en": "El Meraj Clinic — behind Carrefour Maadi",
      "address_ar": "4018 شارع أحمد البدوي، المعراج العلوي، خلف كارفور المعادي، القاهرة",
      "address_en": "4018 Ahmed El Badawy St., Upper Meraj, behind Carrefour Maadi, Cairo",
      "working_hours_ar": "بالحجز المسبق — تواصل معنا لتحديد الموعد",
      "working_hours_en": "By appointment — contact us to schedule",
      "map_embed_url": "https://www.google.com/maps?q=%D8%A7%D9%84%D9%85%D8%B9%D8%B1%D8%A7%D8%AC%20%D8%A7%D9%84%D8%B9%D9%84%D9%88%D9%8A%20%D8%AE%D9%84%D9%81%20%D9%83%D8%A7%D8%B1%D9%81%D9%88%D8%B1%20%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D8%AF%D9%8A%20%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9&z=15&output=embed",
      "directions_url": "",
      "phone": ""
    }
  ]'::jsonb,
  'https://www.facebook.com/share/19ES9k9XE6/', 'https://www.instagram.com/', '', 'https://www.tiktok.com/', '',
  10000, 'مريض تمت متابعته وعلاجه', 'Patients Treated',
  5000, 'جراحة ناجحة', 'Successful Surgeries',
  15, 'عامًا من الخبرة الجراحية', 'Years of Experience'
)
on conflict (id) do nothing;

-- ─── Seed: navigation (only when the table is empty) ───────────────────────

insert into public.site_navigation (location, label_ar, label_en, href, sort_order)
select v.location, v.label_ar, v.label_en, v.href, v.sort_order
from (
  values
    ('navbar', 'الرئيسية', 'Home', '/', 0),
    ('navbar', 'عن الدكتور', 'About', '/about/', 1),
    ('navbar', 'الخدمات', 'Services', '/services/', 2),
    ('navbar', 'آراء المرضى', 'Reviews', '/reviews/', 3),
    ('navbar', 'الفيديوهات', 'Videos', '/videos/', 4),
    ('navbar', 'المقالات', 'Articles', '/articles/', 5),
    ('navbar', 'تواصل معنا', 'Contact', '/contact/', 6),
    ('footer_quick', 'الرئيسية', 'Home', '/', 0),
    ('footer_quick', 'عن الدكتور', 'About', '/about/', 1),
    ('footer_quick', 'الخدمات', 'Services', '/services/', 2),
    ('footer_quick', 'آراء المرضى', 'Reviews', '/reviews/', 3),
    ('footer_quick', 'الفيديوهات', 'Videos', '/videos/', 4),
    ('footer_quick', 'المقالات', 'Articles', '/articles/', 5),
    ('footer_quick', 'تواصل معنا', 'Contact', '/contact/', 6),
    ('footer_services', 'جراحة القولون والمستقيم والشرج', 'Colon, Rectal & Anal Surgery', '/services/#colorectal-surgery', 0),
    ('footer_services', 'الجراحة العامة والمناظير', 'General & Laparoscopic Surgery', '/services/#general-surgery', 1),
    ('footer_services', 'جراحة الأورام', 'Surgical Oncology', '/services/#surgical-oncology', 2)
) as v (location, label_ar, label_en, href, sort_order)
where not exists (select 1 from public.site_navigation);

-- ─── 9. Your admin account ─────────────────────────────────────────────────
-- Replace the e-mail with the one you created in Authentication → Users, then run this line.

-- insert into public.admin_users (email) values ('doctor@example.com') on conflict do nothing;
