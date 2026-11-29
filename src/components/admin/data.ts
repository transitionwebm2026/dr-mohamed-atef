'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { describeError, listRows, saveOrder } from '@/lib/supabase/cms';
import type { TableName, Tables } from '@/lib/supabase/types';

/** Load a table for the dashboard (+ reload / local updates). */
export function useRows<T extends TableName>(table: T, options?: Parameters<typeof listRows<T>>[1]) {
  const [rows, setRows] = useState<Tables[T][]>([]);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(options ?? {});

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listRows(table, JSON.parse(key)));
    } catch (error) {
      toast.error('تعذر تحميل البيانات', { description: describeError(error) });
    } finally {
      setLoading(false);
    }
  }, [table, key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { rows, setRows, loading, reload };
}

/** Move one row up/down among `list` and persist sort_order for the whole list. */
export async function moveAndSave<R extends { id: string }>(table: TableName, list: R[], index: number, delta: -1 | 1): Promise<R[] | null> {
  const target = index + delta;
  if (target < 0 || target >= list.length) return null;
  const next = [...list];
  [next[index], next[target]] = [next[target]!, next[index]!];
  try {
    await saveOrder(
      table,
      next.map((r) => r.id),
    );
    return next.map((r, i) => ({ ...r, sort_order: i }));
  } catch (error) {
    toast.error('تعذر حفظ الترتيب', { description: describeError(error) });
    return null;
  }
}

/** Warn before closing the tab with unsaved edits. */
export function useBeforeUnload(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
}

/** URL-safe slug from (preferably English) text: "Laser Hemorrhoid Care" → "laser-hemorrhoid-care". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** `?new=1` on a module URL (from the overview's quick-create buttons). */
export function useQuickCreate(onCreate: () => void, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === '1') {
      params.delete('new');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
      onCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
}
