-- Removes four sub-specialties from the services tree (colorectal cancer, breast, stomach & liver, gynaecological) with their procedures.
-- Run once in Supabase → SQL Editor. Children go with the parent (parent_id ... on delete cascade).
-- The site and the /admin dashboard both read the `services` table, so this removes it from both.
delete from public.services where slug = 'colorectal-oncology';

-- Leftover check: should return 0 rows
select slug from public.services
where slug in ('colorectal-oncology', 'laparoscopic-colectomy', 'low-anterior-resection',
               'abdominoperineal-resection', 'obstructing-colon-tumors');

-- ─── Also remove the three surgical-oncology sub-specialties (breast, stomach & liver, gynaecological) ───
-- Their procedures go with them (parent_id ... on delete cascade). The department itself stays.
delete from public.services where slug in ('breast-oncology', 'gastric-oncology', 'gynecologic-oncology');

-- Leftover check: should return 0 rows
select slug from public.services
where slug in ('breast-oncology', 'gastric-oncology', 'gynecologic-oncology',
               'breast-conserving-surgery', 'modified-radical-mastectomy', 'sentinel-node-biopsy', 'oncoplastic-breast-surgery',
               'total-gastrectomy', 'subtotal-gastrectomy', 'partial-hepatectomy', 'liver-metastasectomy',
               'radical-hysterectomy', 'ovarian-cytoreduction', 'endometrial-staging', 'pelvic-lymphadenectomy');
