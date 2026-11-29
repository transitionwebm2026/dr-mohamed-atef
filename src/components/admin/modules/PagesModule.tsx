'use client';

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { PAGES, sectionsOf, type PageKey } from '@/lib/cms/sections';
import type { SectionRow } from '@/lib/supabase/types';
import { useRows } from '../data';
import { LinkButton, PageHeader, Select, Spinner, Tabs } from '../ui';
import { SectionEditor } from './SectionEditor';

/** Pick a page, then edit its hero, every section's copy / images / lists and its closing CTA. */
export function PagesModule() {
  const { rows, setRows, loading } = useRows('page_sections', { order: [{ column: 'section_key' }] });
  const [page, setPage] = useState<PageKey>('home');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('page');
    if (requested && PAGES.some((p) => p.key === requested)) setPage(requested as PageKey);
  }, []);

  const byKey = useMemo(() => new Map(rows.map((r) => [r.section_key, r])), [rows]);
  const defs = sectionsOf(page);
  const current = PAGES.find((p) => p.key === page)!;

  const onSaved = (row: SectionRow) =>
    setRows((list) => (list.some((r) => r.section_key === row.section_key) ? list.map((r) => (r.section_key === row.section_key ? row : r)) : [...list, row]));

  return (
    <>
      <PageHeader
        title="نصوص وصور الصفحات"
        description="اختر الصفحة ثم افتح أي قسم لتعديل البانر والعناوين والأوصاف والأزرار والصور — بالعربي والإنجليزي جنبًا إلى جنب."
        actions={
          <LinkButton href={`/ar${current.path}`} external icon={<ExternalLink />}>
            معاينة «{current.label}»
          </LinkButton>
        }
      />

      <div className="mb-6 hidden md:block">
        <Tabs tabs={PAGES.map((p) => ({ key: p.key, label: p.label, count: sectionsOf(p.key).length }))} active={page} onChange={setPage} />
      </div>
      <div className="mb-6 md:hidden">
        <Select value={page} onChange={(e) => setPage(e.target.value as PageKey)} aria-label="اختر الصفحة">
          {PAGES.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-4">
          {defs.map((def, i) => (
            <SectionEditor key={`${page}-${def.key}`} def={def} row={byKey.get(def.key)} onSaved={onSaved} defaultOpen={i === 0} />
          ))}
        </div>
      )}
    </>
  );
}
