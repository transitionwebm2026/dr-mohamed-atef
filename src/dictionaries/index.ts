import type { Locale } from '@/i18n/config';
import { ar, type Dictionary } from './ar';
import { en } from './en';

const dictionaries: Record<Locale, Dictionary> = { ar, en };

/** Dictionaries are only imported by Server Components; client components receive slices as props. */
export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export { t } from '@/lib/format';

export type { Dictionary };
