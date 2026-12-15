'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, RotateCcw, Save, Undo2 } from 'lucide-react';
import { describeError, saveSection } from '@/lib/supabase/cms';
import type { SectionItem, SectionRow } from '@/lib/supabase/types';
import { ICON_OPTIONS, TEXT_FIELDS, type ItemFieldDef, type SectionDef, type SectionValues } from '@/lib/cms/sections';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { useBeforeUnload } from '../data';
import { ImageUploader } from '../media/ImageUploader';
import { useMediaTracker, type MediaTracker } from '../media/useMediaTracker';
import { VideoWithThumbnailUploader } from '../media/VideoWithThumbnailUploader';
import { Repeater } from '../Repeater';
import { Badge, BiField, Button, Field, Select } from '../ui';

type Draft = Record<string, unknown>;

/** DB row (or the built-in defaults) → editable draft. Lists are edited as one-per-line text. */
function toDraft(values: SectionValues): Draft {
  const extra = { ...values.extra_json } as Draft;
  for (const lang of ['ar', 'en']) {
    const list = extra[`list_${lang}`];
    if (Array.isArray(list)) extra[`list_${lang}`] = list.join('\n');
  }
  return { ...values, extra_json: extra };
}

function fromDraft(draft: Draft): SectionValues {
  const extra = { ...(draft.extra_json as Draft) };
  for (const lang of ['ar', 'en']) {
    const list = extra[`list_${lang}`];
    if (typeof list === 'string') extra[`list_${lang}`] = list.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }
  return { ...(draft as unknown as SectionValues), extra_json: extra };
}

function rowValues(row: SectionRow): SectionValues {
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = row;
  return rest;
}

interface SectionEditorProps {
  def: SectionDef;
  row?: SectionRow;
  onSaved: (row: SectionRow) => void;
  defaultOpen?: boolean;
}

export function SectionEditor({ def, row, onSaved, defaultOpen = false }: SectionEditorProps) {
  const defaults = useMemo(() => def.defaults(), [def]);
  const initial = useMemo(() => toDraft(row ? rowValues(row) : defaults), [row, defaults]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(defaultOpen);
  const tracker = useMediaTracker();
  const confirm = useConfirm();

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useBeforeUnload(dirty);

  const extra = draft.extra_json as Draft;
  const set = (patch: Draft) => setDraft((d) => ({ ...d, ...patch }));
  const setExtra = (patch: Draft) => setDraft((d) => ({ ...d, extra_json: { ...(d.extra_json as Draft), ...patch } }));
  const placeholder = (field: string) => ({
    ar: String((defaults as unknown as Draft)[`${field}_ar`] ?? ''),
    en: String((defaults as unknown as Draft)[`${field}_en`] ?? ''),
  });

  const save = async () => {
    setSaving(true);
    try {
      const saved = await saveSection(fromDraft(draft));
      await tracker.commit();
      setDraft(toDraft(rowValues(saved)));
      onSaved(saved);
      toast.success('تم الحفظ بنجاح', { description: def.label });
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  const restoreDefaults = async () => {
    const ok = await confirm({
      title: 'استعادة النص الأصلي؟',
      message: 'ستعود الحقول لنص الموقع الأصلي (ستُزال الصور والفيديو المرفوعة لهذا القسم بعد الحفظ).',
      confirmLabel: 'استعادة',
      tone: 'primary',
    });
    if (!ok) return;
    for (const url of [draft.image_url, extra.mobile_image_url, extra.video_url, extra.video_thumbnail_url, ...itemImages(items)]) {
      if (typeof url === 'string' && url) tracker.removed(url);
    }
    setDraft(toDraft(defaults));
  };

  const revert = async () => {
    await tracker.discard();
    setDraft(initial);
  };

  const items = (extra.items as SectionItem[] | undefined) ?? [];
  const imageKeys = (def.items?.fields ?? []).filter((f) => f.type === 'image').map((f) => f.key);
  const itemImages = (list: SectionItem[]) => list.flatMap((item) => imageKeys.map((k) => item[k]).filter((u): u is string => typeof u === 'string' && Boolean(u)));
  // A removed card takes its uploaded picture with it (deleted from Storage once saved)
  const setItems = (next: SectionItem[]) => {
    const kept = new Set(itemImages(next));
    for (const url of itemImages(items)) if (!kept.has(url)) tracker.removed(url);
    setExtra({ items: next });
  };

  return (
    <section className={cn('rounded-2xl border bg-white shadow-card transition-colors', dirty ? 'border-gold' : 'border-stone-200')}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-start sm:px-6">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-ink">{def.label}</span>
            {dirty ? <Badge tone="gold">تعديلات غير محفوظة</Badge> : row ? <Badge tone="green">مُعدّل من اللوحة</Badge> : <Badge>النص الأصلي</Badge>}
          </span>
          {def.description ? <span className="mt-1 block text-xs leading-relaxed text-stone-500">{def.description}</span> : null}
        </span>
        <ChevronDown className={cn('size-5 shrink-0 text-stone-400 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open ? (
        <div className="grid gap-6 border-t border-stone-100 px-5 py-5 sm:px-6">
          {TEXT_FIELDS.map((field) => {
            const f = def.fields[field];
            if (!f) return null;
            return (
              <BiField
                key={field}
                label={f.label}
                name={field}
                draft={draft}
                onChange={set}
                multiline={f.multiline}
                rows={f.multiline ? (field === 'body' ? 6 : 3) : undefined}
                hint={f.hint}
                placeholder={placeholder(field)}
              />
            );
          })}

          {def.extras?.map((e) => <BiField key={e.key} label={e.label} name={e.key} draft={extra} onChange={setExtra} />)}

          {def.list ? <BiField label={def.list.label} name="list" draft={extra} onChange={setExtra} multiline rows={4} hint={def.list.hint ?? 'سطر لكل عنصر.'} /> : null}

          {def.image ? (
            <div className={cn('grid gap-5', def.image.mobile ? 'md:grid-cols-[2fr_1fr]' : 'md:max-w-md')}>
              <ImageUploader
                label={def.image.label}
                hint={def.image.hint}
                value={String(draft.image_url ?? '')}
                onChange={(url) => set({ image_url: url })}
                builtIn={def.image.builtIn}
                folder={def.image.folder}
                aspect={def.image.mobile ? '21/9' : def.key === 'about_doctor_word' ? '4/5' : '1/1'}
                tracker={tracker}
              />
              {def.image.mobile ? (
                <ImageUploader
                  label="صورة الموبايل (اختياري)"
                  hint="إن تُركت فارغة تُستخدم صورة الكمبيوتر."
                  value={String(extra.mobile_image_url ?? '')}
                  onChange={(url) => setExtra({ mobile_image_url: url })}
                  builtIn={draft.image_url ? undefined : def.image.mobile.builtIn}
                  folder={def.image.folder}
                  aspect="9/16"
                  tracker={tracker}
                  className="mx-auto w-full max-w-56 md:max-w-none"
                />
              ) : null}
            </div>
          ) : null}

          {def.video ? (
            <Field label={def.video.label}>
              <VideoWithThumbnailUploader
                value={{
                  video: String(extra.video_url ?? ''),
                  thumbnail: String(extra.video_thumbnail_url ?? ''),
                  youtube: String(extra.youtube_url ?? ''),
                }}
                onChange={(patch) =>
                  setExtra({
                    ...(patch.video !== undefined ? { video_url: patch.video } : {}),
                    ...(patch.thumbnail !== undefined ? { video_thumbnail_url: patch.thumbnail } : {}),
                    ...(patch.youtube !== undefined ? { youtube_url: patch.youtube } : {}),
                  })
                }
                orientation={def.video.orientation}
                builtInThumbnail={def.video.builtInThumbnail}
                tracker={tracker}
                thumbnailRequired={false}
              />
            </Field>
          ) : null}

          {def.items ? (
            <Field label={def.items.label} hint={def.items.hint}>
              <Repeater<SectionItem>
                items={items}
                onChange={setItems}
                itemLabel={def.items.itemLabel}
                createItem={() => ({})}
                summary={(item) => String(item.title_ar ?? '')}
                renderItem={(item, update) => def.items!.fields.map((f) => <ItemField key={f.key} def={f} item={item} update={update} tracker={tracker} />)}
              />
            </Field>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-5">
            <Button onClick={() => void save()} loading={saving} disabled={!dirty} icon={<Save />}>
              حفظ
            </Button>
            {dirty ? (
              <Button variant="ghost" icon={<Undo2 />} onClick={() => void revert()}>
                إلغاء التغييرات
              </Button>
            ) : null}
            <Button variant="ghost" icon={<RotateCcw />} onClick={() => void restoreDefaults()} className="ms-auto">
              استعادة النص الأصلي
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ItemField({
  def,
  item,
  update,
  tracker,
}: {
  def: ItemFieldDef;
  item: SectionItem;
  update: (patch: Partial<SectionItem>) => void;
  tracker: MediaTracker;
}) {
  if (def.type === 'image') {
    return (
      <ImageUploader
        label={def.label}
        hint={def.image?.hint}
        value={String(item[def.key] ?? '')}
        onChange={(url) => update({ [def.key]: url })}
        folder={def.image?.folder ?? 'general'}
        aspect={def.image?.aspect ?? '4/3'}
        tracker={tracker}
        className={cn('w-full', def.image?.aspect === '3/4' ? 'max-w-60' : 'max-w-xs')}
      />
    );
  }
  if (def.type === 'icon') {
    return (
      <Field label={def.label} className="sm:max-w-xs">
        <Select value={String(item[def.key] ?? '')} onChange={(e) => update({ [def.key]: e.target.value })}>
          <option value="">تلقائي</option>
          {ICON_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
    );
  }
  return (
    <BiField
      label={def.label}
      name={def.key}
      draft={item}
      onChange={(patch) => update(patch as Partial<SectionItem>)}
      multiline={def.type !== 'text'}
      rows={def.type === 'lines' ? 3 : 3}
      hint={def.type === 'lines' ? 'سطر لكل نقطة.' : undefined}
    />
  );
}
