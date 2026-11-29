'use client';

import { useArticleCardMapper, useArticleRows, useDepartmentFilters } from '@/lib/cms/live';
import type { ArticleCardLabels, ArticleCardView } from '@/lib/cms/views';
import { ArticlesExplorer } from './ArticlesExplorer';
import { FeaturedArticle } from './FeaturedArticle';

interface IndexSource {
  /** Built-in hero article + grid (src/data/articles.ts). */
  featured: ArticleCardView;
  grid: ArticleCardView[];
  cardLabels: ArticleCardLabels;
  categoryLabels: Record<string, string>;
}

/** Live articles index: the "مقال رئيسي" (is_hero_featured, else the newest) + every other article. */
function useArticlesIndex({ featured, grid, cardLabels, categoryLabels }: IndexSource) {
  const rows = useArticleRows();
  const toCard = useArticleCardMapper(cardLabels, categoryLabels);
  if (!rows) return { featured, grid };
  const hero = rows.find((r) => r.is_hero_featured) ?? rows[0]!;
  return { featured: toCard(hero), grid: rows.filter((r) => r.id !== hero.id).map(toCard) };
}

export function LiveFeaturedArticle({ label, readLabel, ...source }: IndexSource & { label: string; readLabel: string }) {
  const { featured } = useArticlesIndex(source);
  return <FeaturedArticle article={featured} label={label} readLabel={readLabel} />;
}

export function LiveArticlesExplorer({
  categories: builtInCategories,
  labels,
  ...source
}: IndexSource & {
  categories: { key: string; label: string }[];
  labels: { all: string; filter: string; empty: string; read: string };
}) {
  const { grid } = useArticlesIndex(source);
  const categories = useDepartmentFilters(builtInCategories);
  return <ArticlesExplorer articles={grid} categories={categories} labels={labels} />;
}
