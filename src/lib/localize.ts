import { localeMeta, type Locale } from '@/i18n/config';
import type { Dictionary } from '@/dictionaries';
import { articleCategories } from '@/data/articles';
import { departments } from '@/data/services';
import type { Article, Review, VideoItem } from '@/data/types';
import { articleCard, reviewView, videoView, type ArticleCardLabels, type ArticleCardView, type ReviewView, type VideoView } from '@/lib/cms/views';

/** Server-side projection of bilingual data into lean, single-locale props for client components. */

export function articleCardLabels(lang: Locale, dict: Dictionary): ArticleCardLabels {
  return { coverAlt: dict.articles.detail.coverAlt, minRead: dict.common.minRead, intl: localeMeta[lang].intl };
}

/** Department id → name (the built-in article / video categories). */
export function categoryLabels(lang: Locale): Record<string, string> {
  return Object.fromEntries(departments.map((d) => [d.id, d.title[lang]]));
}

export function toArticleCard(article: Article, lang: Locale, dict: Dictionary): ArticleCardView {
  return articleCard(article, lang, articleCardLabels(lang, dict), articleCategories[article.category]?.[lang] ?? '');
}

export function toReviewCard(review: Review, lang: Locale): ReviewView {
  return reviewView(review, lang);
}

export function toFacadeVideo(video: VideoItem, lang: Locale): VideoView {
  return videoView(video, lang);
}
