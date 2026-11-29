'use client';

import type { ReactNode } from 'react';
import type { GlobalsRow } from '@/lib/supabase/types';
import { useCms } from './CmsProvider';
import { tx } from './text';

export type SectionTextField = 'title' | 'subtitle' | 'body' | 'cta_primary' | 'cta_secondary';

/**
 * A piece of page copy that the CMS can override.
 * Server components pass the built-in text as children; once the live content arrives the
 * value from page_sections (`<s>.<f>_<lang>`) replaces it. Blank CMS fields keep the children.
 */
export function LiveText({ s, f, children }: { s: string; f: SectionTextField; children?: ReactNode }) {
  const { data, lang } = useCms();
  const value = tx(data?.sections[s], f, lang);
  return <>{value ?? children}</>;
}

type GlobalTextField = {
  [K in keyof GlobalsRow]-?: K extends `${infer F}_ar` ? F : never;
}[keyof GlobalsRow];

/** Same as LiveText for the single-row site_globals (e.g. site_name, footer_bio). */
export function LiveGlobal({ f, children }: { f: GlobalTextField; children?: ReactNode }) {
  const { data, lang } = useCms();
  const value = tx(data?.globals, f, lang);
  return <>{value ?? children}</>;
}
