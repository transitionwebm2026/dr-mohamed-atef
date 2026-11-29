'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';
import { Button, IconButton } from './ui';

interface RepeaterProps<T> {
  items: T[];
  onChange: (items: T[]) => void;
  /** Singular noun for buttons and confirmations, e.g. "نقطة". */
  itemLabel: string;
  createItem: () => T;
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  /** Short summary shown in each card header. */
  summary?: (item: T, index: number) => string;
  max?: number;
}

/** An ordered list of editable cards: add, remove (with confirmation), move up / down. */
export function Repeater<T>({ items, onChange, itemLabel, createItem, renderItem, summary, max }: RepeaterProps<T>) {
  const confirm = useConfirm();

  const update = (index: number, patch: Partial<T>) => onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next);
  };
  const remove = async (index: number) => {
    const ok = await confirm({ title: `حذف ${itemLabel} رقم ${index + 1}؟`, message: 'سيُحذف من الموقع بعد الضغط على "حفظ".' });
    if (ok) onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className="grid min-w-0 gap-3">
      {items.map((item, index) => (
        <div key={index} className="min-w-0 rounded-2xl border border-stone-200 bg-stone-50/60">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200/70 px-4 py-2">
            <p className="min-w-0 truncate text-sm font-extrabold text-ink">
              <span className="me-2 inline-grid size-6 place-items-center rounded-full bg-ink text-[0.7rem] text-white">{index + 1}</span>
              {summary?.(item, index) || `${itemLabel} ${index + 1}`}
            </p>
            <div className="flex shrink-0 items-center">
              <IconButton label="تحريك لأعلى" icon={<ArrowUp />} onClick={() => move(index, -1)} disabled={index === 0} />
              <IconButton label="تحريك لأسفل" icon={<ArrowDown />} onClick={() => move(index, 1)} disabled={index === items.length - 1} />
              <IconButton label={`حذف ${itemLabel}`} icon={<Trash2 />} tone="danger" onClick={() => void remove(index)} />
            </div>
          </div>
          <div className="grid gap-4 p-4 [&>*]:min-w-0">{renderItem(item, (patch) => update(index, patch), index)}</div>
        </div>
      ))}
      {max === undefined || items.length < max ? (
        <Button variant="secondary" icon={<Plus />} onClick={() => onChange([...items, createItem()])} className="justify-self-start">
          إضافة {itemLabel}
        </Button>
      ) : null}
    </div>
  );
}
