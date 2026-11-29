'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clapperboard,
  DownloadCloud,
  ExternalLink,
  HelpCircle,
  MessageSquareQuote,
  Newspaper,
  PanelsTopLeft,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { countRows, describeError, getGlobals, insertRows, listRows, saveGlobals } from '@/lib/supabase/cms';
import type { TableName } from '@/lib/supabase/types';
import { SECTIONS } from '@/lib/cms/sections';
import { useConfirm } from '../ConfirmDialog';
import { Badge, Button, Card, LinkButton, PageHeader, Spinner } from '../ui';

type Counts = Record<'articles' | 'videos' | 'services' | 'reviews' | 'faqs' | 'site_navigation' | 'page_sections', number> & {
  globals: boolean;
};

const COUNTED: (keyof Omit<Counts, 'globals'>)[] = ['articles', 'videos', 'services', 'reviews', 'faqs', 'site_navigation', 'page_sections'];

export function Overview() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [importing, setImporting] = useState(false);
  const confirm = useConfirm();

  const load = useCallback(async () => {
    try {
      const values = await Promise.all(COUNTED.map((t) => countRows(t as TableName)));
      const globals = Boolean(await getGlobals());
      setCounts({ ...(Object.fromEntries(COUNTED.map((t, i) => [t, values[i]!])) as Omit<Counts, 'globals'>), globals });
    } catch (error) {
      toast.error('تعذر تحميل الملخص', { description: describeError(error) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const missingSections = counts ? Math.max(0, SECTIONS.length - counts.page_sections) : 0;
  const emptyTables = counts
    ? (['services', 'videos', 'articles', 'reviews', 'faqs', 'site_navigation'] as const).filter((t) => counts[t] === 0)
    : [];
  const needsImport = Boolean(counts && (emptyTables.length > 0 || missingSections > 0 || !counts.globals));

  const runImport = async () => {
    const ok = await confirm({
      title: 'استيراد محتوى الموقع الحالي؟',
      message: 'سيتم نسخ النصوص والخدمات والفيديوهات والمقالات والآراء والأسئلة الموجودة حاليًا على الموقع إلى قاعدة البيانات — في الجداول الفارغة فقط، بدون المساس بأي شيء عدّلته.',
      confirmLabel: 'ابدأ الاستيراد',
      tone: 'primary',
    });
    if (!ok) return;
    setImporting(true);
    try {
      const d = await import('@/lib/cms/defaults');
      let added = 0;
      if (!counts?.globals) {
        await saveGlobals(d.defaultGlobals());
        added += 1;
      }
      const jobs: [TableName, () => object[]][] = [
        ['site_navigation', d.defaultNavigation],
        ['services', d.defaultServices],
        ['videos', d.defaultVideos],
        ['articles', d.defaultArticles],
        ['reviews', d.defaultReviews],
        ['faqs', d.defaultFaqs],
      ];
      for (const [table, rows] of jobs) {
        if ((counts?.[table as keyof Counts] ?? 0) === 0) added += await insertRows(table, rows() as never[]);
      }
      const existing = new Set((await listRows('page_sections', { order: [{ column: 'section_key' }], select: 'section_key' })).map((s) => s.section_key));
      added += await insertRows('page_sections', d.defaultSections().filter((s) => !existing.has(s.section_key)));
      toast.success('تم الاستيراد بنجاح', { description: `أُضيف ${added} عنصرًا. يمكنك الآن تعديل كل شيء من القائمة الجانبية.` });
      await load();
    } catch (error) {
      toast.error('تعذر إكمال الاستيراد', { description: describeError(error) });
    } finally {
      setImporting(false);
    }
  };

  const stats = [
    { label: 'المقالات', value: counts?.articles, href: '/admin/articles/', icon: Newspaper },
    { label: 'الفيديوهات', value: counts?.videos, href: '/admin/videos/', icon: Clapperboard },
    { label: 'الخدمات والعمليات', value: counts?.services, href: '/admin/services/', icon: Stethoscope },
    { label: 'آراء المرضى', value: counts?.reviews, href: '/admin/reviews/', icon: MessageSquareQuote },
    { label: 'الأسئلة الشائعة', value: counts?.faqs, href: '/admin/faqs/', icon: HelpCircle },
  ];

  const quick = [
    { label: 'مقال جديد', href: '/admin/articles/?new=1', icon: Newspaper },
    { label: 'فيديو جديد', href: '/admin/videos/?new=1', icon: Clapperboard },
    { label: 'رأي مريض', href: '/admin/reviews/?new=1', icon: MessageSquareQuote },
    { label: 'سؤال شائع', href: '/admin/faqs/?new=1', icon: HelpCircle },
    { label: 'قسم / عملية', href: '/admin/services/?new=1', icon: Stethoscope },
    { label: 'تعديل بانر صفحة', href: '/admin/pages/', icon: PanelsTopLeft },
  ];

  return (
    <>
      <PageHeader
        title="لوحة الملخص"
        description="كل ما يظهر على الموقع يُدار من هنا بالعربي والإنجليزي. التعديلات تظهر للزوار بمجرد تحديث الصفحة."
        actions={
          <LinkButton href="/ar/" external variant="gold" icon={<ExternalLink />}>
            عرض الموقع المباشر
          </LinkButton>
        }
      />

      {!counts ? (
        <Spinner />
      ) : (
        <div className="grid gap-6">
          {needsImport ? (
            <Card className="border-gold/50 bg-gold-50/60">
              <div className="flex flex-wrap items-center gap-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold text-ink">
                  <DownloadCloud className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold">ابدأ من محتوى الموقع الحالي</h2>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">
                    قاعدة البيانات لا تحتوي بعد على كل محتوى الموقع
                    {emptyTables.length > 0 ? ` (جداول فارغة: ${emptyTables.length})` : ''}
                    {missingSections > 0 ? ` · ${missingSections} قسم نصي` : ''}. اضغط مرة واحدة لنسخه، ثم عدّل ما تريد.
                  </p>
                </div>
                <Button variant="primary" size="lg" loading={importing} icon={<DownloadCloud />} onClick={() => void runImport()}>
                  استيراد المحتوى الحالي
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="size-4" aria-hidden="true" /> كل محتوى الموقع موجود في قاعدة البيانات ويُدار من هنا.
              </p>
            </Card>
          )}

          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.href}>
                  <Link href={s.href} className="block rounded-2xl border border-stone-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-gold">
                    <span className="grid size-10 place-items-center rounded-xl bg-stone-100 text-ink">
                      <Icon className="size-[1.05rem]" aria-hidden="true" />
                    </span>
                    <p className="mt-4 text-3xl font-extrabold text-ink">{s.value ?? 0}</p>
                    <p className="mt-1 text-sm font-bold text-stone-500">{s.label}</p>
                  </Link>
                </li>
              );
            })}
          </ul>

          <Card title="إضافة سريعة" description="ابدأ مباشرة بإضافة محتوى جديد.">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {quick.map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.href}
                    href={q.href}
                    className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 p-4 text-center text-sm font-bold text-ink transition hover:border-gold hover:bg-gold-50"
                  >
                    <span className="relative grid size-10 place-items-center rounded-full bg-ink text-white">
                      <Icon className="size-4" aria-hidden="true" />
                      <Plus className="absolute -end-1 -bottom-1 size-4 rounded-full bg-gold p-0.5 text-ink" aria-hidden="true" />
                    </span>
                    {q.label}
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card title="كيف يعمل الموقع مع لوحة التحكم؟">
            <ul className="grid gap-3 text-sm leading-loose text-stone-600">
              <li className="flex gap-2">
                <Badge tone="green">مباشر</Badge> الصفحات تُفتح فورًا بالمحتوى المدمج ثم تُحدَّث بآخر نسخة من لوحة التحكم خلال لحظات.
              </li>
              <li className="flex gap-2">
                <Badge tone="gold">الحقول الفارغة</Badge> أي حقل تتركه فارغًا يعرض النص الأصلي للموقع تلقائيًا.
              </li>
              <li className="flex gap-2">
                <Badge tone="blue">محركات البحث</Badge> لتضمين آخر التعديلات في صفحات HTML (أفضل للـ SEO) أعد بناء الموقع ورفعه دوريًا.
              </li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
