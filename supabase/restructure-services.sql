-- Run once in Supabase → SQL Editor (project rgioflqewxqiapjladfz).
-- The site and the /admin dashboard both read the `services` table, so this changes both.
--
-- 1. Removes the colorectal-cancer sub-specialty ("أورام القولون والمستقيم") with its 4 procedures.
-- 2. Surgical oncology: replaces the 3 sub-specialties (breast / stomach & liver / gynaecological)
--    with ONE flat list of six cancer procedures directly under the department (no filter pills).
--    The six kept procedures are moved, the other six are deleted with their old parents.

delete from public.services where slug = 'colorectal-oncology';

do $$
declare
  dept uuid;
  grp  uuid;
begin
  select id into dept from public.services where slug = 'surgical-oncology';
  if dept is null then
    raise notice 'surgical-oncology not found — nothing to do';
    return;
  end if;

  insert into public.services (parent_id, slug, title_ar, title_en, image_url, sort_order)
  values (dept, 'oncology-procedures', 'جراحات الأورام', 'Cancer surgery', '/images/services/breast-oncology.webp', 0)
  on conflict (slug) do update set parent_id = excluded.parent_id
  returning id into grp;

  update public.services s
  set parent_id = grp, sort_order = v.ord
  from (values
    ('breast-conserving-surgery', 0),
    ('modified-radical-mastectomy', 1),
    ('total-gastrectomy', 2),
    ('partial-hepatectomy', 3),
    ('radical-hysterectomy', 4),
    ('ovarian-cytoreduction', 5)
  ) as v (slug, ord)
  where s.slug = v.slug;

  -- Old sub-specialties go; their remaining procedures go with them (on delete cascade)
  delete from public.services where slug in ('breast-oncology', 'gastric-oncology', 'gynecologic-oncology');
end;
$$;

-- Check: should list exactly the six procedures under 'oncology-procedures'
select c.slug, c.title_ar, c.sort_order
from public.services c
join public.services p on p.id = c.parent_id
where p.slug = 'oncology-procedures'
order by c.sort_order;
