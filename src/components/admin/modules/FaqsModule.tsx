'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, BarChart3, HelpCircle, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { deleteRow, describeError, getGlobals, insertRow, saveGlobals, updateRow } from '@/lib/supabase/cms';
import type { FaqRow, GlobalsRow, RowInput } from '@/lib/supabase/types';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { moveAndSave, useQuickCreate, useRows } from '../data';
import { BiField, Button, Card, EmptyState, Field, IconButton, Modal, PageHeader, Spinner, Tabs, TextInput, Toggle } from '../ui';

type Scope = 'all' | 'home' | 'services';

export function FaqsModule() {
  const { rows, setRows, loading } = useRows('faqs');
  const [scope, setScope] = useState<Scope>('all');
  const [editing, setEditing] = useState<FaqRow | 'new' | null>(null);
  const confirm = useConfirm();

  useQuickCreate(() => setEditing('new'), !loading);

  const visible = scope === 'all' ? rows : rows.filter((r) => (scope === 'home' ? r.show_on_home : r.show_on_services));

  const move = async (row: FaqRow, delta: -1 | 1) => {
    const next = await moveAndSave('faqs', rows, rows.indexOf(row), delta);
    if (next) setRows(next);
  };

  const toggle = async (row: FaqRow, key: 'show_on_home' | 'show_on_services') => {
    try {
      const saved = await updateRow('faqs', row.id, { [key]: !row[key] });
      setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      toast.success('تم الحفظ بنجاح');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: FaqRow) => {
    const ok = await confirm({ title: 'حذف هذا السؤال؟', message: row.question_ar });
    if (!ok) return;
    try {
      await deleteRow('faqs', row.id);
      setRows((all) => all.filter((r) => r.id !== row.id));
      toast.success('تم الحذف بنجاح');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  const chip = (active: boolean, label: string, onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn('h-8 rounded-full px-3 text-xs font-bold transition-colors', active ? 'bg-ink text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200')}
    >
      {label}
    </button>
  );

  return (
    <>
      <PageHeader
        title="الأسئلة الشائعة والأرقام"
        description="عدّل أرقام الإنجازات الثلاثة، وأدر الأسئلة الشائعة واختر أين يظهر كل سؤال: الرئيسية (يُفضّل 4) أو صفحة الخدمات."
        actions={
          <Button icon={<Plus />} onClick={() => setEditing('new')}>
            سؤال جديد
          </Button>
        }
      />

      <CountersCard />

      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <HelpCircle className="size-5 text-gold-600" aria-hidden="true" /> الأسئلة الشائعة
        </h2>
        <Tabs<Scope>
          tabs={[
            { key: 'all', label: 'الكل', count: rows.length },
            { key: 'home', label: 'في الرئيسية', count: rows.filter((r) => r.show_on_home).length },
            { key: 'services', label: 'في صفحة الخدمات', count: rows.filter((r) => r.show_on_services).length },
          ]}
          active={scope}
          onChange={setScope}
        />
      </div>

      {loading ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <EmptyState icon={<HelpCircle />} title="لا توجد أسئلة هنا" description="أضف سؤالًا جديدًا أو استورد الأسئلة الحالية من لوحة الملخص." />
      ) : (
        <ul className="grid gap-3">
          {visible.map((row) => {
            const index = rows.indexOf(row);
            return (
              <li key={row.id} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-ink">{row.question_ar}</p>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-500">{row.answer_ar}</p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <IconButton label="تحريك لأعلى" icon={<ArrowUp />} disabled={index === 0} onClick={() => void move(row, -1)} />
                    <IconButton label="تحريك لأسفل" icon={<ArrowDown />} disabled={index === rows.length - 1} onClick={() => void move(row, 1)} />
                    <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing(row)} />
                    <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                  {chip(row.show_on_home, 'عرض في الرئيسية', () => void toggle(row, 'show_on_home'))}
                  {chip(row.show_on_services, 'عرض في صفحة الخدمات', () => void toggle(row, 'show_on_services'))}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing ? (
        <FaqForm
          row={editing === 'new' ? undefined : editing}
          nextOrder={rows.length}
          defaultScope={scope}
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

function FaqForm({
  row,
  nextOrder,
  defaultScope,
  onClose,
  onSaved,
}: {
  row?: FaqRow;
  nextOrder: number;
  defaultScope: Scope;
  onClose: () => void;
  onSaved: (row: FaqRow) => void;
}) {
  const [draft, setDraft] = useState<RowInput<'faqs'>>(
    () =>
      row ?? {
        question_ar: '',
        question_en: '',
        answer_ar: '',
        answer_en: '',
        show_on_home: defaultScope === 'home',
        show_on_services: defaultScope !== 'home',
      },
  );
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<RowInput<'faqs'>>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    if (!draft.question_ar?.trim() || !draft.answer_ar?.trim()) return toast.error('اكتب السؤال والإجابة بالعربية على الأقل.');
    setSaving(true);
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...values } = draft as FaqRow;
      const saved = row ? await updateRow('faqs', row.id, values) : await insertRow('faqs', { ...values, sort_order: nextOrder });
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
      title={row ? 'تعديل السؤال' : 'سؤال جديد'}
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
        <BiField label="السؤال" name="question" draft={d} onChange={set} required />
        <BiField label="الإجابة" name="answer" draft={d} onChange={set} multiline rows={5} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Toggle checked={Boolean(draft.show_on_home)} onChange={(v) => set({ show_on_home: v })} label="عرض في الرئيسية" />
          <Toggle checked={Boolean(draft.show_on_services)} onChange={(v) => set({ show_on_services: v })} label="عرض في صفحة الخدمات" />
        </div>
      </div>
    </Modal>
  );
}

const STATS = [1, 2, 3] as const;
const STAT_HINTS = ['مثال: عدد المرضى', 'مثال: عدد الجراحات', 'مثال: سنوات الخبرة'];

/** The three animated achievement counters (site_globals stat_1…3). */
function CountersCard() {
  const [globals, setGlobals] = useState<GlobalsRow | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const g = await getGlobals();
        if (!g) {
          const { defaultGlobals } = await import('@/lib/cms/defaults');
          setDraft(defaultGlobals() as unknown as Record<string, unknown>);
        } else {
          setGlobals(g);
          setDraft(g as unknown as Record<string, unknown>);
        }
      } catch (error) {
        toast.error('تعذر تحميل الأرقام', { description: describeError(error) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const patch: Partial<GlobalsRow> = {};
      for (const n of STATS) {
        Object.assign(patch, {
          [`stat_${n}_value`]: Math.max(0, Math.round(Number(draft[`stat_${n}_value`]) || 0)),
          [`stat_${n}_label_ar`]: String(draft[`stat_${n}_label_ar`] ?? ''),
          [`stat_${n}_label_en`]: String(draft[`stat_${n}_label_en`] ?? ''),
        });
      }
      // First save ever: create the settings row with the site's current values
      const base = globals ? {} : ((await import('@/lib/cms/defaults')).defaultGlobals() as Partial<GlobalsRow>);
      const saved = await saveGlobals({ ...base, ...patch });
      setGlobals(saved);
      setDraft(saved as unknown as Record<string, unknown>);
      toast.success('تم الحفظ بنجاح', { description: 'ستظهر الأرقام الجديدة في الرئيسية وصفحة عن الدكتور.' });
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <BarChart3 className="size-5 text-gold-600" aria-hidden="true" /> أرقام الإنجازات (العدادات المتحركة)
        </span>
      }
      description="تظهر في شريط الأرقام بالرئيسية وفي صفحة عن الدكتور — تُعرض بعلامة + قبل الرقم."
      actions={
        <Button onClick={() => void save()} loading={saving} disabled={loading} icon={<Save />}>
          حفظ الأرقام
        </Button>
      }
    >
      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {STATS.map((n, i) => (
            <div key={n} className="grid gap-4 rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
              <Field label={`الرقم ${n}`} hint={STAT_HINTS[i]}>
                <TextInput
                  type="number"
                  min={0}
                  dir="ltr"
                  className="text-lg font-extrabold"
                  value={String(draft[`stat_${n}_value`] ?? 0)}
                  onChange={(e) => setDraft((d) => ({ ...d, [`stat_${n}_value`]: e.target.value }))}
                />
              </Field>
              <BiField label="الوصف تحت الرقم" name={`stat_${n}_label`} draft={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
