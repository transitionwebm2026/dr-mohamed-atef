'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '@/i18n/config';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import type { CmsBundle } from '@/lib/supabase/types';
import snapshot from '@/data/cms-snapshot.json';
import { bundleHasContent, normalizeBundle, toLive, type LiveCms } from './bundle';

/**
 * Instant first paint + live hydration.
 *
 * 1. The HTML is rendered from the built-in content (src/data + dictionaries), or from
 *    src/data/cms-snapshot.json when the build pulled a snapshot of the CMS (`npm run build`
 *    with Supabase configured) — so the first paint never waits for the network.
 * 2. After hydration the latest content is fetched from Supabase in ONE request and every
 *    live component re-renders with it. The result is cached for the session, so further
 *    pages (and reloads) start from the newest content.
 */

interface CmsContextValue {
  lang: Locale;
  data: LiveCms | null;
}

const CmsContext = createContext<CmsContextValue>({ lang: 'ar', data: null });

const CACHE_KEY = 'cms:bundle:v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

const snapshotBundle = normalizeBundle(snapshot);
const initialData: LiveCms | null = bundleHasContent(snapshotBundle) ? toLive(snapshotBundle) : null;

function readCache(): CmsBundle | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { at, bundle } = JSON.parse(raw) as { at: number; bundle: unknown };
    if (Date.now() - at > CACHE_TTL_MS) return null;
    return normalizeBundle(bundle);
  } catch {
    return null;
  }
}

function writeCache(bundle: CmsBundle) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), bundle }));
  } catch {
    /* storage full / blocked — the live fetch still works */
  }
}

export function CmsProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  const [data, setData] = useState<LiveCms | null>(initialData);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    const cached = readCache();
    if (cached) setData(bundleHasContent(cached) ? toLive(cached) : initialData);

    import('@/lib/supabase/public')
      .then(({ fetchCmsBundle }) => fetchCmsBundle())
      .then((bundle) => {
        if (cancelled) return;
        writeCache(bundle);
        // An empty project (nothing imported yet) keeps the built-in content
        setData(bundleHasContent(bundle) ? toLive(bundle) : initialData);
      })
      .catch(() => {
        /* offline / Supabase down → keep what is on screen */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return <CmsContext.Provider value={{ lang, data }}>{children}</CmsContext.Provider>;
}

export function useCms(): CmsContextValue {
  return useContext(CmsContext);
}
