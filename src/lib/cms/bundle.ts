import type { CmsBundle, GlobalsRow, NavLocation, NavRow, SectionRow } from '@/lib/supabase/types';

/** Shape-check + defaults for anything that claims to be a CMS bundle (RPC result, cache, snapshot). */
export function normalizeBundle(raw: unknown): CmsBundle {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Partial<CmsBundle>;
  const list = <T,>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);
  return {
    globals: b.globals && typeof b.globals === 'object' ? (b.globals as GlobalsRow) : null,
    navigation: list(b.navigation),
    sections: list(b.sections),
    services: list(b.services),
    videos: list(b.videos),
    articles: list(b.articles),
    reviews: list(b.reviews),
    faqs: list(b.faqs),
  };
}

/** True when the bundle holds anything at all (an empty project behaves like "no CMS"). */
export function bundleHasContent(bundle: CmsBundle): boolean {
  return Boolean(
    bundle.globals ||
      bundle.navigation.length ||
      bundle.sections.length ||
      bundle.services.length ||
      bundle.videos.length ||
      bundle.articles.length ||
      bundle.reviews.length ||
      bundle.faqs.length,
  );
}

/** Bundle re-shaped for fast lookups by the live components. */
export interface LiveCms {
  globals: GlobalsRow | null;
  /** Only locations that have rows in the database (others fall back to the built-in links). */
  nav: Partial<Record<NavLocation, NavRow[]>>;
  sections: Record<string, SectionRow>;
  services: CmsBundle['services'];
  videos: CmsBundle['videos'];
  articles: CmsBundle['articles'];
  reviews: CmsBundle['reviews'];
  faqs: CmsBundle['faqs'];
}

export function toLive(bundle: CmsBundle): LiveCms {
  const nav: LiveCms['nav'] = {};
  for (const row of [...bundle.navigation].sort((a, b) => a.sort_order - b.sort_order)) {
    (nav[row.location] ??= []).push(row);
  }
  return {
    globals: bundle.globals,
    nav,
    sections: Object.fromEntries(bundle.sections.map((s) => [s.section_key, s])),
    services: bundle.services,
    videos: [...bundle.videos].sort((a, b) => a.sort_order - b.sort_order),
    articles: [...bundle.articles].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? '')),
    reviews: [...bundle.reviews].sort((a, b) => a.sort_order - b.sort_order),
    faqs: [...bundle.faqs].sort((a, b) => a.sort_order - b.sort_order),
  };
}
