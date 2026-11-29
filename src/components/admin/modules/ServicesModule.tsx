'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, FolderPlus, Home, Pencil, Plus, Save, Stethoscope, Trash2 } from 'lucide-react';
import { deleteMedia, deleteRow, describeError, insertRow, updateRow } from '@/lib/supabase/cms';
import type { RowInput, ServiceRow } from '@/lib/supabase/types';
import { ICON_OPTIONS } from '@/lib/cms/sections';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { moveAndSave, slugify, SLUG_PATTERN, useQuickCreate, useRows } from '../data';
import { ImageUploader } from '../media/ImageUploader';
import { collectMedia, useMediaTracker } from '../media/useMediaTracker';
import { Badge, BiField, Button, EmptyState, Field, IconButton, Modal, PageHeader, Select, Spinner, TextInput, Toggle } from '../ui';

type Level = 0 | 1 | 2;
const LEVEL_LABEL: Record<Level, string> = { 0: 'قسم رئيسي', 1: 'تخصص فرعي', 2: 'عملية / إجراء' };

type Draft = Record<string, unknown>;

interface Editing {
  level: Level;
  parentId: string | null;
  row?: ServiceRow;
}

const byOrder = (a: ServiceRow, b: ServiceRow) => a.sort_order - b.sort_order;

export function ServicesModule() {
  const { rows, setRows, loading, reload } = useRows('services');
  const [editing, setEditing] = useState<Editing | null>(null);
  const confirm = useConfirm();

  const children = useMemo(() => {
    const map = new Map<string | null, ServiceRow[]>();
    for (const r of rows) map.set(r.parent_id, [...(map.get(r.parent_id) ?? []), r]);
    for (const list of map.values()) list.sort(byOrder);
    return map;
  }, [rows]);
  const roots = children.get(null) ?? [];

  useQuickCreate(() => setEditing({ level: 0, parentId: null }), !loading);

  const descendants = (id: string): ServiceRow[] => (children.get(id) ?? []).flatMap((c) => [c, ...descendants(c.id)]);

  const move = async (row: ServiceRow, delta: -1 | 1) => {
    const siblings = children.get(row.parent_id) ?? [];
    const next = await moveAndSave('services', siblings, siblings.indexOf(row), delta);
    if (next) setRows((all) => all.map((r) => next.find((n) => n.id === r.id) ?? r));
  };

  const toggleFeatured = async (row: ServiceRow) => {
    try {
      const saved = await updateRow('services', row.id, { is_featured_home: !row.is_featured_home });
      setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      toast.success(saved.is_featured_home ? 'ستظهر في الرئيسية' : 'أُزيلت من الرئيسية');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: ServiceRow) => {
    const nested = descendants(row.id);
    const ok = await confirm({
      title: `حذف «${row.title_ar || row.slug}»؟`,
      message: nested.length > 0 ? `سيتم حذف ${nested.length} عنصرًا بداخله أيضًا (تخصصات فرعية وعمليات) وصورها.` : 'سيُحذف من الموقع مع صورته.',
    });
    if (!ok) return;
    try {
      await deleteRow('services', row.id);
      await deleteMedia(collectMedia([row, ...nested]));
      const gone = new Set([row.id, ...nested.map((n) => n.id)]);
      setRows((all) => all.filter((r) => !gone.has(r.id)));
      toast.success('تم الحذف بنجاح');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  const actions = (row: ServiceRow, level: Level) => {
    const siblings = children.get(row.parent_id) ?? [];
    const index = siblings.indexOf(row);
    return (
      <div className="flex shrink-0 items-center">
        <IconButton label="تحريك لأعلى" icon={<ArrowUp />} disabled={index === 0} onClick={() => void move(row, -1)} />
        <IconButton label="تحريك لأسفل" icon={<ArrowDown />} disabled={index === siblings.length - 1} onClick={() => void move(row, 1)} />
        <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing({ level, parentId: row.parent_id, row })} />
        <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
      </div>
    );
  };

  const featuredToggle = (row: ServiceRow) => (
    <button
      type="button"
      onClick={() => void toggleFeatured(row)}
      aria-pressed={row.is_featured_home}
      title="عرض في الرئيسية"
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
        row.is_featured_home ? 'bg-gold text-ink' : 'bg-stone-100 text-stone-500 hover:bg-stone-200',
      )}
    >
      <Home className="size-3.5" aria-hidden="true" />
      {row.is_featured_home ? 'في الرئيسية' : 'عرض في الرئيسية'}
    </button>
  );

  return (
    <>
      <PageHeader
        title="الخدمات والعمليات"
        description="كل قسم رئيسي يحتوي على تخصصات فرعية، وكل تخصص فرعي يحتوي على عملياته. فعّل «عرض في الرئيسية» لأي عنصر ليظهر في كروت العمليات المميزة (يُفضّل 3)."
        actions={
          <Button icon={<Plus />} onClick={() => setEditing({ level: 0, parentId: null })}>
            قسم رئيسي جديد
          </Button>
        }
      />

      {loading ? (
        <Spinner />
      ) : roots.length === 0 ? (
        <EmptyState
          icon={<Stethoscope />}
          title="لا توجد أقسام بعد"
          description="الموقع يعرض الخدمات الأصلية حاليًا. استوردها من لوحة الملخص أو أضف قسمًا جديدًا."
          action={
            <Button icon={<Plus />} onClick={() => setEditing({ level: 0, parentId: null })}>
              قسم رئيسي جديد
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5">
          {roots.map((dept) => (
            <section key={dept.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
              <header className="flex flex-wrap items-center gap-4 border-b border-stone-100 p-4 sm:px-6">
                <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  {dept.image_url ? <img src={dept.image_url} alt="" className="size-full object-cover" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Badge tone="gold">{LEVEL_LABEL[0]}</Badge>
                    <span className="font-extrabold text-ink">{dept.title_ar}</span>
                  </p>
                  <p className="mt-1 truncate text-xs text-stone-500" dir="ltr">
                    /services/#{dept.slug}
                  </p>
                </div>
                {featuredToggle(dept)}
                {actions(dept, 0)}
              </header>

              <div className="grid gap-3 bg-stone-50/50 p-4 sm:px-6">
                {(children.get(dept.id) ?? []).map((group) => {
                  const procedures = children.get(group.id) ?? [];
                  return (
                    <div key={group.id} className="rounded-xl border border-stone-200 bg-white">
                      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2">
                            <Badge tone="blue">{LEVEL_LABEL[1]}</Badge>
                            <span className="font-bold text-ink">{group.title_ar}</span>
                            <span className="text-xs text-stone-400">
                              {procedures.length > 0 ? `(${procedures.length} عملية)` : '(فارغ — لن يظهر على الموقع حتى تضيف عمليات)'}
                            </span>
                          </p>
                        </div>
                        {featuredToggle(group)}
                        {actions(group, 1)}
                      </div>
                      <ul className="divide-y divide-stone-100 border-t border-stone-100">
                        {procedures.map((proc) => (
                          <li key={proc.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 ps-8">
                            <span className="size-9 shrink-0 overflow-hidden rounded-lg bg-stone-100" title={proc.image_url ? undefined : 'تستخدم صورة التخصص الفرعي'}>
                              {proc.image_url || group.image_url ? (
                                <img src={proc.image_url || group.image_url} alt="" className={cn('size-full object-cover', !proc.image_url && 'opacity-45')} />
                              ) : null}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{proc.title_ar}</span>
                            {featuredToggle(proc)}
                            {actions(proc, 2)}
                          </li>
                        ))}
                      </ul>
                      <div className="border-t border-stone-100 px-4 py-2.5 ps-8">
                        <Button size="sm" variant="ghost" icon={<Plus />} onClick={() => setEditing({ level: 2, parentId: group.id })}>
                          إضافة عملية في «{group.title_ar}»
                        </Button>
                      </div>
                    </div>
                  );
                })}
                <Button size="sm" variant="secondary" icon={<FolderPlus />} onClick={() => setEditing({ level: 1, parentId: dept.id })} className="justify-self-start">
                  إضافة تخصص فرعي
                </Button>
              </div>
            </section>
          ))}
        </div>
      )}

      {editing ? (
        <ServiceForm
          editing={editing}
          nextOrder={(children.get(editing.parentId) ?? []).length}
          onClose={() => setEditing(null)}
          onSaved={(row) => {
            setRows((all) => (all.some((r) => r.id === row.id) ? all.map((r) => (r.id === row.id ? row : r)) : [...all, row]));
            setEditing(null);
          }}
          onConflict={() => void reload()}
        />
      ) : null}
    </>
  );
}

function toDraft(row: ServiceRow | undefined): Draft {
  const extra = (row?.extra_json ?? {}) as Draft;
  const lines = (v: unknown) => (Array.isArray(v) ? v.join('\n') : String(v ?? ''));
  return {
    slug: row?.slug ?? '',
    title_ar: row?.title_ar ?? '',
    title_en: row?.title_en ?? '',
    short_desc_ar: row?.short_desc_ar ?? '',
    short_desc_en: row?.short_desc_en ?? '',
    full_desc_ar: row?.full_desc_ar ?? '',
    full_desc_en: row?.full_desc_en ?? '',
    image_url: row?.image_url ?? '',
    is_featured_home: row?.is_featured_home ?? false,
    icon: String(extra.icon ?? ''),
    highlights_ar: lines(extra.highlights_ar),
    highlights_en: lines(extra.highlights_en),
    tags_ar: lines(extra.tags_ar),
    tags_en: lines(extra.tags_en),
    stay_ar: String(extra.stay_ar ?? ''),
    stay_en: String(extra.stay_en ?? ''),
    recovery_ar: String(extra.recovery_ar ?? ''),
    recovery_en: String(extra.recovery_en ?? ''),
  };
}

const splitLines = (v: unknown) =>
  String(v ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

function ServiceForm({
  editing,
  nextOrder,
  onClose,
  onSaved,
  onConflict,
}: {
  editing: Editing;
  nextOrder: number;
  onClose: () => void;
  onSaved: (row: ServiceRow) => void;
  onConflict: () => void;
}) {
  const { level, parentId, row } = editing;
  const [draft, setDraft] = useState<Draft>(() => toDraft(row));
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(row));
  const tracker = useMediaTracker();
  const set = (patch: Draft) =>
    setDraft((d) => {
      const next = { ...d, ...patch };
      if (!slugTouched && 'title_en' in patch) next.slug = slugify(String(patch.title_en));
      return next;
    });

  const close = () => {
    void tracker.discard();
    onClose();
  };

  const save = async () => {
    const slug = String(draft.slug).trim();
    if (!String(draft.title_ar).trim()) return toast.error('اكتب الاسم بالعربية.');
    if (!SLUG_PATTERN.test(slug)) return toast.error('الرابط (slug) يجب أن يكون بحروف إنجليزية صغيرة وأرقام وشرطات فقط، مثل: laser-hemorrhoids');

    const extra = { ...(row?.extra_json ?? {}) } as Draft;
    if (level === 0) {
      Object.assign(extra, {
        icon: draft.icon || 'general',
        highlights_ar: splitLines(draft.highlights_ar),
        highlights_en: splitLines(draft.highlights_en),
        tags_ar: splitLines(draft.tags_ar),
        tags_en: splitLines(draft.tags_en),
      });
    }
    if (level === 2) {
      Object.assign(extra, { stay_ar: draft.stay_ar, stay_en: draft.stay_en, recovery_ar: draft.recovery_ar, recovery_en: draft.recovery_en });
    }
    const values: RowInput<'services'> = {
      slug,
      title_ar: String(draft.title_ar),
      title_en: String(draft.title_en),
      short_desc_ar: String(draft.short_desc_ar),
      short_desc_en: String(draft.short_desc_en),
      full_desc_ar: String(draft.full_desc_ar),
      full_desc_en: String(draft.full_desc_en),
      image_url: String(draft.image_url),
      is_featured_home: Boolean(draft.is_featured_home),
      extra_json: extra,
    };

    setSaving(true);
    try {
      const saved = row
        ? await updateRow('services', row.id, values)
        : await insertRow('services', { ...values, parent_id: parentId, sort_order: nextOrder });
      await tracker.commit();
      toast.success('تم الحفظ بنجاح');
      onSaved(saved);
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
      if (/duplicate/i.test(String((error as Error).message))) onConflict();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      size="lg"
      title={`${row ? 'تعديل' : 'إضافة'} ${LEVEL_LABEL[level]}`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            إلغاء
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Save />}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <BiField label="الاسم" name="title" draft={draft} onChange={set} required />
        <Field
          label="الرابط (slug)"
          hint={level === 0 ? 'يُستخدم في رابط القسم على صفحة الخدمات وفي تصنيف المقالات والفيديوهات.' : 'معرّف فريد بالإنجليزية — يُنشأ تلقائيًا من الاسم الإنجليزي.'}
          required
        >
          <TextInput
            dir="ltr"
            value={String(draft.slug)}
            onChange={(e) => {
              setSlugTouched(true);
              setDraft((d) => ({ ...d, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }));
            }}
            placeholder="laser-hemorrhoids"
          />
        </Field>

        {level !== 1 ? (
          <BiField
            label={level === 0 ? 'وصف مختصر (يظهر على الكارت)' : 'وصف العملية'}
            name="short_desc"
            draft={draft}
            onChange={set}
            multiline
            rows={3}
          />
        ) : null}
        {level === 0 ? <BiField label="الوصف الكامل (أعلى قسم التفاصيل)" name="full_desc" draft={draft} onChange={set} multiline rows={5} /> : null}

        {level === 0 ? (
          <>
            <BiField label="أهم المميزات (سطر لكل ميزة)" name="highlights" draft={draft} onChange={set} multiline rows={3} />
            <BiField label="كلمات مختصرة على الكارت (سطر لكل كلمة)" name="tags" draft={draft} onChange={set} multiline rows={3} />
            <Field label="الأيقونة" className="sm:max-w-xs">
              <Select value={String(draft.icon)} onChange={(e) => set({ icon: e.target.value })}>
                {ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        ) : null}

        {level === 2 ? (
          <div className="grid gap-6 md:grid-cols-2">
            <BiField label="مدة الإقامة" name="stay" draft={draft} onChange={set} placeholder={{ ar: 'إقامة: يوم واحد', en: 'Stay: Day case' }} />
            <BiField label="مدة التعافي" name="recovery" draft={draft} onChange={set} placeholder={{ ar: 'تعافٍ: 3–7 أيام', en: 'Recovery: 3–7 days' }} />
          </div>
        ) : null}

        <div className="md:max-w-md">
          <ImageUploader
            label={level === 0 ? 'صورة القسم' : level === 1 ? 'صورة التخصص الفرعي' : 'صورة العملية'}
            hint={level === 2 ? 'إن تُركت فارغة تُستخدم صورة التخصص الفرعي.' : undefined}
            value={String(draft.image_url)}
            onChange={(url) => set({ image_url: url })}
            folder="services"
            aspect="4/3"
            tracker={tracker}
          />
        </div>

        <Toggle
          checked={Boolean(draft.is_featured_home)}
          onChange={(v) => set({ is_featured_home: v })}
          label="عرض في الرئيسية"
          description="يظهر ضمن كروت «جراحات دقيقة بنتائج تدوم» في الصفحة الرئيسية."
        />
      </div>
    </Modal>
  );
}
