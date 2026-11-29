'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Home, MessageSquareQuote, Pencil, Plus, Save, Star, Trash2 } from 'lucide-react';
import { deleteRow, describeError, insertRow, updateRow } from '@/lib/supabase/cms';
import type { ReviewRow, RowInput } from '@/lib/supabase/types';
import { useConfirm } from '../ConfirmDialog';
import { moveAndSave, useQuickCreate, useRows } from '../data';
import { Badge, BiField, Button, EmptyState, Field, IconButton, Modal, PageHeader, Spinner, StarInput, Toggle } from '../ui';

export function ReviewsModule() {
  const { rows, setRows, loading } = useRows('reviews');
  const [editing, setEditing] = useState<ReviewRow | 'new' | null>(null);
  const confirm = useConfirm();

  useQuickCreate(() => setEditing('new'), !loading);

  const move = async (index: number, delta: -1 | 1) => {
    const next = await moveAndSave('reviews', rows, index, delta);
    if (next) setRows(next);
  };

  const toggleHome = async (row: ReviewRow) => {
    try {
      const saved = await updateRow('reviews', row.id, { is_featured_home: !row.is_featured_home });
      setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      toast.success(saved.is_featured_home ? 'سيظهر في سلايدر الرئيسية' : 'أُزيل من سلايدر الرئيسية');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: ReviewRow) => {
    const ok = await confirm({ title: `حذف رأي «${row.patient_name_ar}»؟` });
    if (!ok) return;
    try {
      await deleteRow('reviews', row.id);
      setRows((all) => all.filter((r) => r.id !== row.id));
      toast.success('تم الحذف بنجاح');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  return (
    <>
      <PageHeader
        title="آراء المرضى"
        description="الآراء تظهر بنفس الترتيب هنا في صفحة الآراء، والمفعّل عليها «عرض في الرئيسية» تظهر في سلايدر الرئيسية."
        actions={
          <Button icon={<Plus />} onClick={() => setEditing('new')}>
            رأي جديد
          </Button>
        }
      />

      {loading ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote />}
          title="لا توجد آراء بعد"
          description="الموقع يعرض الآراء الأصلية حاليًا. استوردها من لوحة الملخص أو أضف رأيًا جديدًا."
          action={
            <Button icon={<Plus />} onClick={() => setEditing('new')}>
              رأي جديد
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((row, index) => (
            <li key={row.id} className="flex flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-ink">{row.patient_name_ar || '—'}</p>
                  <p className="mt-0.5 text-xs text-stone-500">{row.procedure_ar}</p>
                </div>
                <span className="flex shrink-0 items-center gap-0.5" dir="ltr" aria-label={`${row.rating} من 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={n <= row.rating ? 'size-4 fill-gold text-gold' : 'size-4 text-stone-300'} aria-hidden="true" />
                  ))}
                </span>
              </div>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-600">{row.review_ar}</p>
              <div className="mt-auto flex items-center justify-between border-t border-stone-100 pt-2">
                {row.is_featured_home ? <Badge tone="gold">في الرئيسية</Badge> : <span />}
                <div className="flex">
                  <IconButton label={row.is_featured_home ? 'إزالة من الرئيسية' : 'عرض في الرئيسية'} icon={<Home className={row.is_featured_home ? 'text-amber-600' : undefined} />} onClick={() => void toggleHome(row)} />
                  <IconButton label="تحريك لأعلى" icon={<ArrowUp />} disabled={index === 0} onClick={() => void move(index, -1)} />
                  <IconButton label="تحريك لأسفل" icon={<ArrowDown />} disabled={index === rows.length - 1} onClick={() => void move(index, 1)} />
                  <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing(row)} />
                  <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <ReviewForm
          row={editing === 'new' ? undefined : editing}
          nextOrder={rows.length}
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

function ReviewForm({ row, nextOrder, onClose, onSaved }: { row?: ReviewRow; nextOrder: number; onClose: () => void; onSaved: (row: ReviewRow) => void }) {
  const [draft, setDraft] = useState<RowInput<'reviews'>>(
    () =>
      row ?? {
        patient_name_ar: '',
        patient_name_en: '',
        procedure_ar: '',
        procedure_en: '',
        rating: 5,
        review_ar: '',
        review_en: '',
        is_featured_home: true,
      },
  );
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<RowInput<'reviews'>>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    if (!draft.patient_name_ar?.trim() || !draft.review_ar?.trim()) return toast.error('اكتب اسم المريض ونص الرأي بالعربية على الأقل.');
    setSaving(true);
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...values } = draft as ReviewRow;
      const saved = row ? await updateRow('reviews', row.id, values) : await insertRow('reviews', { ...values, sort_order: nextOrder });
      toast.success('تم الحفظ بنجاح');
      onSaved(saved);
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
      onClose={onClose}
      size="lg"
      title={row ? 'تعديل رأي المريض' : 'رأي مريض جديد'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            إلغاء
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Save />}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <BiField label="اسم المريض" name="patient_name" draft={d} onChange={set} required hint="يمكن كتابة الاسم الأول أو الحروف الأولى فقط حفاظًا على الخصوصية." />
        <BiField label="العملية / الخدمة" name="procedure" draft={d} onChange={set} />
        <BiField label="نص الرأي" name="review" draft={d} onChange={set} multiline rows={5} required />
        <Field label="التقييم">
          <StarInput value={draft.rating ?? 5} onChange={(rating) => set({ rating })} />
        </Field>
        <Toggle checked={Boolean(draft.is_featured_home)} onChange={(v) => set({ is_featured_home: v })} label="عرض في سلايدر الرئيسية" />
      </div>
    </Modal>
  );
}
