import { normalizeBundle } from '@/lib/cms/bundle';
import { getPublicSupabase } from './client';
import type { ArticleRow, CmsBundle } from './types';

/**
 * Public reads used by the website. This module (and supabase-js with it) is loaded lazily
 * after the page has rendered, so it never delays the first paint.
 */

/** Every public table in one round-trip (`public.cms_bundle()`). */
export async function fetchCmsBundle(): Promise<CmsBundle> {
  const { data, error } = await getPublicSupabase().rpc('cms_bundle');
  if (error) throw new Error(error.message);
  return normalizeBundle(data);
}

/** One article with its full body. */
export async function fetchArticle(slug: string): Promise<ArticleRow | null> {
  const { data, error } = await getPublicSupabase().from('articles').select('*').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ArticleRow | null) ?? null;
}
