'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ExternalLink, Home, Newspaper, Pencil, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { deleteMedia, deleteRow, describeError, insertRow, updateRow } from '@/lib/supabase/cms';
import type { ArticleRow, RowInput } from '@/lib/supabase/types';
import { ARTICLE_SHELL_SLUG } from '@/lib/cms/text';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { slugify, SLUG_PATTERN, useBeforeUnload, useQuickCreate, useRows } from '../data';
import { ImageUploader } from '../media/ImageUploader';
import { collectMedia, useMediaTracker } from '../media/useMediaTracker';
import { Badge, BiField, Button, EmptyState, Field, IconButton, Modal, PageHeader, Select, Spinner, TextInput, Toggle } from '../ui';

const today = () => new Date().toISOString().slice(0, 10);

export function ArticlesModule() {
  const { rows, setRows, loading, reload } = useRows('articles', { order: [{ column: 'published_at', ascending: false }, { column: 'created_at', ascending: false }] });
  const services = useRows('services');
  const [editing, setEditing] = useState<ArticleRow | 'new' | null>(null);
  const confirm = useConfirm();

  const departments = useMemo(
    () => services.rows.filter((s) => !s.parent_id).sort((a, b) => a.sort_order - b.sort_order).map((s) => ({ value: s.slug, label: s.title_ar })),
    [services.rows],
  );

  useQuickCreate(() => setEditing('new'), !loading);

  const patch = async (row: ArticleRow, values: Partial<ArticleRow>, message: string) => {
    try {
      const saved = await updateRow('articles', row.id, values);
      if (values.is_hero_featured) {
        // Only one hero article at a time
        await Promise.all(rows.filter((r) => r.id !== row.id && r.is_hero_featured).map((r) => updateRow('articles', r.id, { is_hero_featured: false })));
        await reload();
      } else {
        setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      }
      toast.success(message);
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: ArticleRow) => {
    const ok = await confirm({ title: `حذف المقال «${row.title_ar}»؟`, message: 'سيُحذف المقال وصورة الغلاف نهائيًا.' });
    if (!ok) return;
    try {
      await deleteRow('articles', row.id);
      await deleteMedia(collectMedia(row));
      setRows((all) => all.filter((r) => r.id !== row.id));
      toast.success('تم حذف المقال');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  return (
    <>
      <PageHeader
        title="المقالات الطبية"
        description="اكتب المقال بالعربي والإنجليزي، اختر قسمه وصورة الغلاف. «مقال رئيسي» يظهر كبيرًا أعلى صفحة المقالات، و«عرض في الرئيسية» يثبّته في الصفحة الرئيسية."
        actions={
          <Button icon={<Plus />} onClick={() => setEditing('new')}>
            مقال جديد
          </Button>
        }
      />

      {loading ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Newspaper />}
          title="لا توجد مقالات بعد"
          description="الموقع يعرض المقالات الأصلية حاليًا. استوردها من لوحة الملخص أو اكتب مقالًا جديدًا."
          action={
            <Button icon={<Plus />} onClick={() => setEditing('new')}>
              مقال جديد
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-card sm:flex-nowrap">
              <span className="aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                {row.cover_image_url ? <img src={row.cover_image_url} alt="" className="size-full object-cover" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5">
                  {row.is_hero_featured ? (
                    <Badge tone="gold">
                      <Sparkles className="size-3" aria-hidden="true" /> مقال رئيسي
                    </Badge>
                  ) : null}
                  {row.is_home_featured ? <Badge tone="blue">في الرئيسية</Badge> : null}
                  <Badge>{departments.find((d) => d.value === row.department)?.label ?? (row.department || 'بدون قسم')}</Badge>
                </p>
                <p className="mt-1.5 line-clamp-1 font-extrabold text-ink">{row.title_ar || 'بدون عنوان'}</p>
                <p className="mt-0.5 text-xs text-stone-500" dir="ltr">
                  {row.published_at} · /articles/{row.slug}/
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <IconButton
                  label={row.is_hero_featured ? 'المقال الرئيسي حاليًا' : 'اجعله المقال الرئيسي'}
                  icon={<Sparkles className={row.is_hero_featured ? 'text-amber-600' : undefined} />}
                  disabled={row.is_hero_featured}
                  onClick={() => void patch(row, { is_hero_featured: true }, 'أصبح المقال الرئيسي')}
                />
                <IconButton
                  label={row.is_home_featured ? 'إزالة من الرئيسية' : 'عرض في الرئيسية'}
                  icon={<Home className={row.is_home_featured ? 'text-sky-600' : undefined} />}
                  onClick={() => void patch(row, { is_home_featured: !row.is_home_featured }, row.is_home_featured ? 'أُزيل من الرئيسية' : 'سيظهر في الرئيسية')}
                />
                <a
                  href={`/ar/articles/${row.slug}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="عرض على الموقع"
                  aria-label="عرض على الموقع"
                  className="grid size-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-ink"
                >
                  <ExternalLink className="size-4" />
                </a>
                <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing(row)} />
                <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <ArticleForm
          row={editing === 'new' ? undefined : editing}
          departments={departments}
          onClose={() => setEditing(null)}
          onSaved={async (row) => {
            if (row.is_hero_featured) {
              await Promise.all(rows.filter((r) => r.id !== row.id && r.is_hero_featured).map((r) => updateRow('articles', r.id, { is_hero_featured: false })));
            }
            setEditing(null);
            await reload();
          }}
        />
      ) : null}
    </>
  );
}

function ArticleForm({
  row,
  departments,
  onClose,
  onSaved,
}: {
  row?: ArticleRow;
  departments: { value: string; label: string }[];
  onClose: () => void;
  onSaved: (row: ArticleRow) => Promise<void>;
}) {
  const initial: RowInput<'articles'> = row ?? {
    slug: '',
    department: departments[0]?.value ?? '',
    category_ar: '',
    category_en: '',
    title_ar: '',
    title_en: '',
    excerpt_ar: '',
    excerpt_en: '',
    content_ar: '',
    content_en: '',
    takeaways_ar: '',
    takeaways_en: '',
    cover_image_url: '',
    read_time: 5,
    is_hero_featured: false,
    is_home_featured: false,
    published_at: today(),
  };
  const [draft, setDraft] = useState<RowInput<'articles'>>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(row));
  const [saving, setSaving] = useState(false);
  const tracker = useMediaTracker();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useBeforeUnload(dirty);

  const set = (patch: Partial<RowInput<'articles'>>) =>
    setDraft((d) => {
      const next = { ...d, ...patch };
      if (!slugTouched && patch.title_en !== undefined) next.slug = slugify(patch.title_en);
      return next;
    });

  const close = () => {
    void tracker.discard();
    onClose();
  };

  // Suggest a reading time from the Arabic body (~180 words / minute)
  const suggestedTime = Math.max(1, Math.round((draft.content_ar ?? '').split(/\s+/).filter(Boolean).length / 180));

  const save = async () => {
    const slug = (draft.slug ?? '').trim();
    if (!draft.title_ar?.trim()) return toast.error('اكتب عنوان المقال بالعربية.');
    if (!SLUG_PATTERN.test(slug)) return toast.error('الرابط (slug) يجب أن يكون بحروف إنجليزية صغيرة وأرقام وشرطات فقط.');
    if (slug === ARTICLE_SHELL_SLUG) return toast.error(`الرابط «${ARTICLE_SHELL_SLUG}» محجوز — اختر رابطًا آخر.`);
    if (!draft.content_ar?.trim()) return toast.error('اكتب محتوى المقال بالعربية.');
    setSaving(true);
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...values } = draft as ArticleRow;
      const saved = row ? await updateRow('articles', row.id, { ...values, slug }) : await insertRow('articles', { ...values, slug });
      await tracker.commit();
      toast.success('تم حفظ المقال بنجاح');
      await onSaved(saved);
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  const d = draft as Record<string, unknown>;

  return (
    <Modal
      open
      onClose={close}
      size="xl"
      title={row ? 'تعديل المقال' : 'مقال جديد'}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            إلغاء
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Save />}>
            حفظ المقال
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-6">
          <BiField label="عنوان المقال" name="title" draft={d} onChange={set} required />
          <BiField label="ملخص قصير (يظهر على الكارت وفي نتائج البحث)" name="excerpt" draft={d} onChange={set} multiline rows={3} />
          <BiField
            label="محتوى المقال"
            name="content"
            draft={d}
            onChange={set}
            multiline
            rows={16}
            required
            hint={
              <>
                اكتب الفقرات واترك سطرًا فارغًا بينها. لبدء عنوان فرعي اكتب في أول السطر <code dir="ltr">## </code> ثم العنوان، مثل:{' '}
                <code>## الأعراض</code>
              </>
            }
          />
          <BiField label="أهم النقاط (سطر لكل نقطة)" name="takeaways" draft={d} onChange={set} multiline rows={4} />
        </div>

        <div className="grid content-start gap-5">
          <ImageUploader
            label="صورة الغلاف"
            value={draft.cover_image_url ?? ''}
            onChange={(url) => set({ cover_image_url: url })}
            folder="articles"
            aspect="16/9"
            tracker={tracker}
          />
          <Field label="الرابط (slug)" hint="يُنشأ من العنوان الإنجليزي — حروف إنجليزية صغيرة وشرطات." required>
            <TextInput
              dir="ltr"
              value={draft.slug ?? ''}
              onChange={(e) => {
                setSlugTouched(true);
                setDraft((x) => ({ ...x, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }));
              }}
              placeholder="laser-hemorrhoids-treatment"
            />
          </Field>
          <Field label="القسم" hint="يحدد فلتر المقال في صفحة المقالات.">
            <Select value={draft.department ?? ''} onChange={(e) => set({ department: e.target.value })}>
              <option value="">بدون قسم</option>
              {departments.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
          <BiField label="وسم مخصص (اختياري)" name="category" draft={d} onChange={set} hint="يظهر بدل اسم القسم على الكارت." />
          <div className="grid grid-cols-2 gap-3">
            <Field label="مدة القراءة (دقائق)" hint={`المقترح: ${suggestedTime}`}>
              <TextInput type="number" min={1} max={60} dir="ltr" value={draft.read_time ?? 5} onChange={(e) => set({ read_time: Math.max(1, Number(e.target.value) || 1) })} />
            </Field>
            <Field label="تاريخ النشر">
              <TextInput type="date" dir="ltr" value={(draft.published_at ?? today()).slice(0, 10)} onChange={(e) => set({ published_at: e.target.value })} />
            </Field>
          </div>
          <div className={cn('grid gap-4 rounded-2xl border border-stone-200 p-4')}>
            <Toggle checked={Boolean(draft.is_hero_featured)} onChange={(v) => set({ is_hero_featured: v })} label="مقال رئيسي (Hero Article)" description="يظهر كبيرًا أعلى صفحة المقالات — مقال واحد فقط." />
            <Toggle checked={Boolean(draft.is_home_featured)} onChange={(v) => set({ is_home_featured: v })} label="عرض في الرئيسية" description="المقالات المختارة تظهر أولًا ثم الأحدث." />
          </div>
        </div>
      </div>
    </Modal>
  );
}
