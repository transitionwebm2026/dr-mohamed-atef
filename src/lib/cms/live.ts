'use client';

import { useMemo } from 'react';
import type { Stat } from '@/data/types';
import type { ArticleRow } from '@/lib/supabase/types';
import { useCms } from './CmsProvider';
import { useGlobals, useLiveRows } from './hooks';
import { tx } from './text';
import {
  articleCard,
  articleFromRow,
  departmentFiltersFromRows,
  departmentViewsFromRows,
  faqViewFromRow,
  featuredFromRows,
  reviewViewFromRow,
  videoViewFromRow,
  type ArticleCardLabels,
  type ArticleCardView,
  type DepartmentView,
  type FaqView,
  type FeaturedView,
  type ReviewView,
  type VideoView,
} from './views';

/**
 * Collection hooks: return the live Supabase content when the table has rows, otherwise the
 * built-in fallback the server rendered. The fallback array is returned as-is (same reference),
 * so nothing re-renders until real content arrives.
 */

export function useDepartments(fallback: DepartmentView[]): DepartmentView[] {
  const rows = useLiveRows('services');
  const { lang } = useCms();
  return useMemo(() => (rows ? departmentViewsFromRows(rows, lang) : fallback), [rows, lang, fallback]);
}

/** Home "featured surgeries": rows flagged is_featured_home (else the top-level departments). */
export function useFeatured(fallback: FeaturedView[]): FeaturedView[] {
  const rows = useLiveRows('services');
  const { lang } = useCms();
  return useMemo(() => {
    if (!rows) return fallback;
    const featured = featuredFromRows(rows, lang);
    if (featured.length > 0) return featured;
    return departmentViewsFromRows(rows, lang).map((d) => ({
      id: d.id,
      departmentId: d.id,
      image: d.image,
      title: d.title,
      description: d.short,
      tag: d.title,
    }));
  }, [rows, lang, fallback]);
}

/** Department pills for the article / video filters. */
export function useDepartmentFilters(fallback: { key: string; label: string }[]) {
  const rows = useLiveRows('services');
  const { lang } = useCms();
  return useMemo(() => (rows ? departmentFiltersFromRows(rows, lang) : fallback), [rows, lang, fallback]);
}

export function useVideoViews(fallback: VideoView[]): VideoView[] {
  const rows = useLiveRows('videos');
  const { lang } = useCms();
  return useMemo(() => (rows ? rows.map((r) => videoViewFromRow(r, lang)) : fallback), [rows, lang, fallback]);
}

/** Live article rows (without bodies), newest first — undefined when the table is empty. */
export function useArticleRows(): ArticleRow[] | undefined {
  return useLiveRows('articles');
}

const NO_FILTERS: { key: string; label: string }[] = [];

/** Article rows → cards, labelled with the department names (live services, else the built-in map). */
export function useArticleCardMapper(labels: ArticleCardLabels, categoryLabels: Record<string, string>) {
  const { lang } = useCms();
  const filters = useDepartmentFilters(NO_FILTERS);
  return useMemo(() => {
    const names = { ...categoryLabels, ...Object.fromEntries(filters.map((f) => [f.key, f.label])) };
    return (row: ArticleRow): ArticleCardView => articleCard(articleFromRow(row), lang, labels, names[row.department] ?? '');
  }, [lang, labels, categoryLabels, filters]);
}

export function useReviewViews(fallback: ReviewView[], scope: 'home' | 'all' = 'all'): ReviewView[] {
  const rows = useLiveRows('reviews');
  const { lang } = useCms();
  return useMemo(() => {
    if (!rows) return fallback;
    const featured = scope === 'home' ? rows.filter((r) => r.is_featured_home) : rows;
    return (featured.length > 0 ? featured : rows).map((r) => reviewViewFromRow(r, lang));
  }, [rows, lang, fallback, scope]);
}

export function useFaqViews(fallback: FaqView[], scope: 'home' | 'services'): FaqView[] {
  const rows = useLiveRows('faqs');
  const { lang } = useCms();
  return useMemo(() => {
    if (!rows) return fallback;
    return rows.filter((r) => (scope === 'home' ? r.show_on_home : r.show_on_services)).map((r) => faqViewFromRow(r, lang));
  }, [rows, lang, fallback, scope]);
}

const STAT_SLOTS: Record<string, 1 | 2 | 3> = { patients: 1, surgeries: 2, years: 3 };

/** The three impact counters (patients · surgeries · years) follow site_globals; other stats stay as built. */
export function useLiveStats(stats: Stat[]): Stat[] {
  const g = useGlobals();
  return useMemo(() => {
    if (!g) return stats;
    return stats.map((stat) => {
      const slot = STAT_SLOTS[stat.id];
      if (!slot) return stat;
      const value = g[`stat_${slot}_value`];
      return {
        ...stat,
        value: typeof value === 'number' && value > 0 ? value : stat.value,
        label: {
          ar: tx(g, `stat_${slot}_label`, 'ar') ?? stat.label.ar,
          en: tx(g, `stat_${slot}_label`, 'en') ?? stat.label.en,
        },
      };
    });
  }, [g, stats]);
}
