'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Clapperboard, Home, Pencil, Play, Plus, Save, Trash2 } from 'lucide-react';
import { deleteMedia, deleteRow, describeError, insertRow, updateRow } from '@/lib/supabase/cms';
import type { RowInput, VideoOrientation, VideoRow } from '@/lib/supabase/types';
import { youtubeId } from '@/lib/cms/text';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { moveAndSave, useQuickCreate, useRows } from '../data';
import { useMediaTracker } from '../media/useMediaTracker';
import { VideoWithThumbnailUploader } from '../media/VideoWithThumbnailUploader';
import { Badge, BiField, Button, EmptyState, Field, IconButton, Modal, PageHeader, Select, Spinner, Tabs, TextInput, Toggle } from '../ui';

type Filter = 'all' | VideoOrientation;

export function VideosModule() {
  const { rows, setRows, loading } = useRows('videos');
  const services = useRows('services');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<VideoRow | 'new' | null>(null);
  const confirm = useConfirm();

  const departments = useMemo(
    () => services.rows.filter((s) => !s.parent_id).sort((a, b) => a.sort_order - b.sort_order).map((s) => ({ value: s.slug, label: s.title_ar })),
    [services.rows],
  );
  const deptName = (slug: string) => departments.find((d) => d.value === slug)?.label;

  useQuickCreate(() => setEditing('new'), !loading);

  const visible = filter === 'all' ? rows : rows.filter((r) => r.orientation === filter);

  const move = async (row: VideoRow, delta: -1 | 1) => {
    const next = await moveAndSave('videos', rows, rows.indexOf(row), delta);
    if (next) setRows(next);
  };

  const toggleHome = async (row: VideoRow) => {
    try {
      const saved = await updateRow('videos', row.id, { is_featured_home: !row.is_featured_home });
      setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      toast.success(saved.is_featured_home ? 'سيظهر في الرئيسية' : 'أُزيل من الرئيسية');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: VideoRow) => {
    const ok = await confirm({ title: `حذف الفيديو «${row.title_ar}»؟`, message: 'سيُحذف من الموقع، ويُحذف ملف الفيديو وصورة الغلاف من التخزين.' });
    if (!ok) return;
    try {
      await deleteRow('videos', row.id);
      await deleteMedia([row.video_file_url, row.thumbnail_url]);
      setRows((all) => all.filter((r) => r.id !== row.id));
      toast.success('تم حذف الفيديو');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  const featuredVertical = rows.filter((r) => r.is_featured_home && r.orientation === 'vertical').length;

  return (
    <>
      <PageHeader
        title="مكتبة الفيديوهات"
        description="لكل فيديو ملف (أو رابط يوتيوب) + صورة غلاف إلزامية تظهر قبل التشغيل. الفيديوهات الطولية 9:16 تظهر كريلز، والعرضية 16:9 تحتها في صفحة الفيديوهات."
        actions={
          <Button icon={<Plus />} onClick={() => setEditing('new')}>
            فيديو جديد
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs<Filter>
          tabs={[
            { key: 'all', label: 'الكل', count: rows.length },
            { key: 'vertical', label: 'طولي 9:16', count: rows.filter((r) => r.orientation === 'vertical').length },
            { key: 'horizontal', label: 'عرضي 16:9', count: rows.filter((r) => r.orientation === 'horizontal').length },
          ]}
          active={filter}
          onChange={setFilter}
        />
        <p className="text-xs font-bold text-stone-500">
          في الرئيسية: {featuredVertical} / 3 {featuredVertical < 3 ? '— تُكمل تلقائيًا بالفيديوهات التالية في الترتيب' : ''}
        </p>
      </div>

      {loading ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Clapperboard />}
          title="لا توجد فيديوهات هنا"
          description="أضف فيديو من جهازك مع صورة الغلاف، أو استورد الفيديوهات الحالية من لوحة الملخص."
          action={
            <Button icon={<Plus />} onClick={() => setEditing('new')}>
              فيديو جديد
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((row) => {
            const index = rows.indexOf(row);
            const source = row.video_file_url ? 'ملف مرفوع' : youtubeId(row.youtube_url) ? 'يوتيوب' : 'بدون فيديو';
            return (
              <li key={row.id} className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
                <div className={cn('relative bg-stone-900', row.orientation === 'vertical' ? 'aspect-[9/16] max-h-80' : 'aspect-video')}>
                  {row.thumbnail_url ? <img src={row.thumbnail_url} alt="" className="absolute inset-0 size-full object-cover" /> : null}
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid size-11 place-items-center rounded-full bg-white/85 text-ink">
                      <Play className="size-4 translate-x-px fill-current" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="absolute start-2 top-2 flex flex-wrap gap-1">
                    <Badge tone={source === 'بدون فيديو' ? 'red' : 'neutral'}>{source}</Badge>
                    {row.is_featured_home ? <Badge tone="gold">في الرئيسية</Badge> : null}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <p className="line-clamp-2 text-sm leading-relaxed font-bold text-ink">{row.title_ar || 'بدون عنوان'}</p>
                  <p className="text-xs text-stone-500">
                    {row.orientation === 'vertical' ? 'طولي' : 'عرضي'}
                    {row.department ? ` · ${deptName(row.department) ?? row.department}` : ''}
                    {row.duration ? ` · ${row.duration}` : ''}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-stone-100 pt-2">
                    <IconButton label={row.is_featured_home ? 'إزالة من الرئيسية' : 'عرض في الرئيسية'} icon={<Home className={row.is_featured_home ? 'text-amber-600' : undefined} />} onClick={() => void toggleHome(row)} />
                    <div className="flex">
                      <IconButton label="تحريك للأمام" icon={<ArrowUp />} disabled={index === 0} onClick={() => void move(row, -1)} />
                      <IconButton label="تحريك للخلف" icon={<ArrowDown />} disabled={index === rows.length - 1} onClick={() => void move(row, 1)} />
                      <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing(row)} />
                      <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing ? (
        <VideoForm
          row={editing === 'new' ? undefined : editing}
          nextOrder={rows.length}
          departments={departments}
          defaultOrientation={filter === 'horizontal' ? 'horizontal' : 'vertical'}
          onClose={() => setEditing(null)}
          onSaved={(row) => {
            setRows((all) => (all.some((r) => r.id === row.id) ? all.map((r) => (r.id === row.id ? row : r)) : [...all, row]));
            setEditing(null);
          }}
        />
      ) : null}
    </>
  );
}

function VideoForm({
  row,
  nextOrder,
  departments,
  defaultOrientation,
  onClose,
  onSaved,
}: {
  row?: VideoRow;
  nextOrder: number;
  departments: { value: string; label: string }[];
  defaultOrientation: VideoOrientation;
  onClose: () => void;
  onSaved: (row: VideoRow) => void;
}) {
  const [draft, setDraft] = useState<RowInput<'videos'>>(
    () =>
      row ?? {
        title_ar: '',
        title_en: '',
        topic_ar: '',
        topic_en: '',
        video_file_url: '',
        youtube_url: '',
        thumbnail_url: '',
        orientation: defaultOrientation,
        duration: '',
        department: '',
        is_featured_home: false,
      },
  );
  const [saving, setSaving] = useState(false);
  const tracker = useMediaTracker();
  const set = (patch: Partial<RowInput<'videos'>>) => setDraft((d) => ({ ...d, ...patch }));

  const close = () => {
    void tracker.discard();
    onClose();
  };

  const save = async () => {
    if (!draft.title_ar?.trim()) return toast.error('اكتب عنوان الفيديو بالعربية.');
    if (!draft.thumbnail_url) return toast.error('صورة الغلاف إلزامية — ارفعها في الخانة رقم 2.');
    if (draft.youtube_url?.trim() && !youtubeId(draft.youtube_url)) return toast.error('رابط يوتيوب غير صحيح.');
    if (!draft.video_file_url && !draft.youtube_url?.trim()) {
      toast.warning('لم يُرفع فيديو ولا رابط يوتيوب', { description: 'سيفتح الكارت صفحة القناة إلى أن تضيف الفيديو.' });
    }
    setSaving(true);
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...values } = draft as VideoRow;
      const saved = row ? await updateRow('videos', row.id, values) : await insertRow('videos', { ...values, sort_order: nextOrder });
      await tracker.commit();
      toast.success('تم الحفظ بنجاح');
      onSaved(saved);
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      size="xl"
      title={row ? 'تعديل الفيديو' : 'فيديو جديد'}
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
        <Field label="اتجاه الفيديو" className="sm:max-w-xs">
          <Select value={draft.orientation} onChange={(e) => set({ orientation: e.target.value as VideoOrientation })}>
            <option value="vertical">طولي 9:16 (ريلز / شورتس)</option>
            <option value="horizontal">عرضي 16:9</option>
          </Select>
        </Field>

        <VideoWithThumbnailUploader
          key={draft.orientation}
          value={{ video: draft.video_file_url ?? '', thumbnail: draft.thumbnail_url ?? '', youtube: draft.youtube_url ?? '' }}
          onChange={(patch) =>
            set({
              ...(patch.video !== undefined ? { video_file_url: patch.video } : {}),
              ...(patch.thumbnail !== undefined ? { thumbnail_url: patch.thumbnail } : {}),
              ...(patch.youtube !== undefined ? { youtube_url: patch.youtube } : {}),
            })
          }
          orientation={draft.orientation ?? 'vertical'}
          tracker={tracker}
        />

        <BiField label="عنوان الفيديو" name="title" draft={draft as Record<string, unknown>} onChange={set} required />
        <BiField
          label="الوسم الصغير على الكارت"
          name="topic"
          draft={draft as Record<string, unknown>}
          onChange={set}
          placeholder={{ ar: 'البواسير', en: 'Haemorrhoids' }}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="المدة" hint="مثال: 0:58">
            <TextInput dir="ltr" value={draft.duration ?? ''} onChange={(e) => set({ duration: e.target.value })} placeholder="1:05" />
          </Field>
          <Field label="القسم" hint="يُستخدم في فلتر صفحة الفيديوهات.">
            <Select value={draft.department ?? ''} onChange={(e) => set({ department: e.target.value })}>
              <option value="">بدون قسم</option>
              {departments.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Toggle
          checked={Boolean(draft.is_featured_home)}
          onChange={(v) => set({ is_featured_home: v })}
          label="عرض في الرئيسية"
          description="الرئيسية تعرض 3 فيديوهات طولية: المختارة هنا أولًا ثم التالية في الترتيب."
        />
      </div>
    </Modal>
  );
}
