import type { Locale } from '@/i18n/config';
import type { SectionItem, SectionRow } from '@/lib/supabase/types';

/**
 * Pure helpers that read bilingual CMS values (`<field>_ar` / `<field>_en`).
 * Every helper returns `undefined` for blank values, so callers can write `live ?? fallback`.
 */

type AnyRecord = object | null | undefined;

const read = (row: AnyRecord, key: string): unknown => (row ? (row as Record<string, unknown>)[key] : undefined);

export function present(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Localised text field, or undefined when empty. */
export function tx(row: AnyRecord, field: string, lang: Locale): string | undefined {
  const value = read(row, `${field}_${lang}`);
  return present(value) ? value : undefined;
}

/** Plain (non-localised) text field, or undefined when empty. */
export function plain(row: AnyRecord, field: string): string | undefined {
  const value = read(row, field);
  return present(value) ? value.trim() : undefined;
}

/** Non-empty lines of a multi-line string. */
export function splitLines(text: string | undefined | null): string[] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Paragraphs separated by one or more blank lines. */
export function splitParagraphs(text: string | undefined | null): string[] {
  return (text ?? '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s*\r?\n\s*/g, ' ').trim())
    .filter(Boolean);
}

/** A localised list stored either as an array or as one item per line. */
export function txList(row: AnyRecord, field: string, lang: Locale): string[] | undefined {
  const value = read(row, `${field}_${lang}`);
  const list = Array.isArray(value)
    ? value.filter(present).map((v) => v.trim())
    : typeof value === 'string'
      ? splitLines(value)
      : [];
  return list.length > 0 ? list : undefined;
}

/** Localised paragraphs of a section's body. */
export function txParagraphs(row: AnyRecord, field: string, lang: Locale): string[] | undefined {
  const list = splitParagraphs(tx(row, field, lang));
  return list.length > 0 ? list : undefined;
}

export type LocalizedItem = Record<string, string | string[]>;

/**
 * A section's repeated items in one language: `{ title_ar, title_en, icon }` → `{ title, icon }`.
 * Lists (`points_ar: [...]` or one-per-line text) become string arrays.
 */
export function localizeItem(item: SectionItem, lang: Locale): LocalizedItem {
  const out: LocalizedItem = {};
  const other = lang === 'ar' ? '_en' : '_ar';
  for (const [key, value] of Object.entries(item)) {
    if (value === undefined || key.endsWith(other)) continue;
    const name = key.endsWith(`_${lang}`) ? key.slice(0, -(lang.length + 1)) : key;
    out[name] = Array.isArray(value) ? value.filter(present) : String(value);
  }
  return out;
}

export function sectionItems(section: SectionRow | undefined, lang: Locale): LocalizedItem[] | undefined {
  const items = section?.extra_json?.items;
  if (!Array.isArray(items) || items.length === 0) return undefined;
  return items.map((item) => localizeItem(item, lang));
}

/** String value of a localised item field. */
export function itemText(item: LocalizedItem, key: string): string {
  const value = item[key];
  return Array.isArray(value) ? value.join(' ') : (value ?? '');
}

/** List value of a localised item field (array, or one entry per line). */
export function itemList(item: LocalizedItem, key: string): string[] {
  const value = item[key];
  return Array.isArray(value) ? value : splitLines(value);
}

/** Resolve a CMS link: internal paths are locale-free ("/about/") → "/ar/about/"; others untouched. */
export function resolveHref(href: string, lang: Locale): string {
  const value = href.trim();
  if (!value) return `/${lang}/`;
  if (/^(https?:|mailto:|tel:|#)/i.test(value)) return value;
  if (/^\/(ar|en)(\/|$)/.test(value)) return value;
  return `/${lang}${value.startsWith('/') ? value : `/${value}`}`;
}

export function isExternalHref(href: string): boolean {
  return /^(https?:)?\/\//i.test(href);
}

/** Slug reserved for the client-rendered page that serves articles published after the last build. */
export const ARTICLE_SHELL_SLUG = 'view';

/** Hero CTA href `whatsapp:<greeting>` → resolved in the browser to the clinic's (CMS) WhatsApp link. */
export const WHATSAPP_HREF_PREFIX = 'whatsapp:';

/** Digits-only phone for tel:/wa.me links (keeps a leading +). */
export function phoneHref(phone: string): string {
  const trimmed = phone.trim();
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${trimmed.replace(/\D/g, '')}`;
}

/** YouTube video id from any common URL form (watch, youtu.be, shorts, embed) — or the id itself. */
export function youtubeId(url: string | undefined | null): string | undefined {
  const value = (url ?? '').trim();
  if (!value) return undefined;
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i);
  return match?.[1];
}

/** Only Google Maps may be embedded; a pasted `<iframe …>` snippet is reduced to its src. */
export function safeMapEmbed(value: string | undefined): string | undefined {
  const raw = (value ?? '').trim();
  const src = raw.startsWith('<') ? raw.match(/src=["']([^"']+)["']/i)?.[1] : raw;
  if (!src) return undefined;
  try {
    const url = new URL(src);
    const google = /(^|\.)google\.[a-z.]+$/i.test(url.hostname) && url.pathname.startsWith('/maps');
    return url.protocol === 'https:' && google ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
