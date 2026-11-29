import { articles as builtInArticles } from '@/data/articles';
import type { Article } from '@/data/types';
import type { ArticleRow } from '@/lib/supabase/types';
import cmsArticles from '@/data/cms-articles.json';
import { ARTICLE_SHELL_SLUG } from './text';
import { articleFromRow } from './views';

export { ARTICLE_SHELL_SLUG };

/**
 * Build-time content (server only). `npm run build` with Supabase configured first runs
 * scripts/cms-snapshot.mjs, which saves the CMS articles (with their bodies) to
 * src/data/cms-articles.json — so articles created in the dashboard get real, indexable pages.
 * Without a snapshot the built-in articles are used.
 */

const snapshotRows = (Array.isArray(cmsArticles) ? cmsArticles : []) as ArticleRow[];

export function buildArticles(): Article[] {
  if (snapshotRows.length === 0) return builtInArticles;
  return snapshotRows
    .filter((r) => r.slug && r.slug !== ARTICLE_SHELL_SLUG)
    .map(articleFromRow)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function buildArticle(slug: string): Article | undefined {
  return buildArticles().find((a) => a.slug === slug);
}
