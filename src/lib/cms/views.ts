import type { Locale } from '@/i18n/config';
import type { Article, ArticleSection, Department, DepartmentId, IconKey, Review, VideoItem } from '@/data/types';
import type { ArticleRow, FaqRow, ReviewRow, ServiceRow, VideoRow } from '@/lib/supabase/types';
import { t } from '@/lib/format';
import { formatDate } from '@/lib/utils';
import { plain, present, splitLines, tx, txList, youtubeId } from './text';

/**
 * Single-locale view models shared by the server (built-in fallback content) and the browser
 * (live Supabase rows). Both sources map to the SAME shapes, so every section renders one way.
 * Pure functions only — safe to import from client components (no data files imported here).
 */

const ICON_KEYS: IconKey[] = [
  'breast', 'colorectal', 'gastric', 'liver', 'gynecologic', 'general', 'oncology', 'patients', 'surgeries',
  'years', 'satisfaction', 'conferences', 'degree', 'hospital', 'award', 'fellowship', 'membership', 'consultant',
];

export function asIconKey(value: unknown, fallback: IconKey = 'general'): IconKey {
  return ICON_KEYS.includes(value as IconKey) ? (value as IconKey) : fallback;
}

// ─── Services ───────────────────────────────────────────────────────────────

export interface ProcedureView {
  id: string;
  title: string;
  description: string;
  stay: string;
  recovery: string;
  image: string;
}

export interface GroupView {
  id: string;
  label: string;
  procedures: ProcedureView[];
}

export interface DepartmentView {
  id: string;
  icon: IconKey;
  image: string;
  title: string;
  short: string;
  description: string;
  highlights: string[];
  tags: string[];
  groups: GroupView[];
}

export interface FeaturedView {
  id: string;
  departmentId: string;
  image: string;
  title: string;
  description: string;
  tag: string;
}

export function departmentView(d: Department, lang: Locale): DepartmentView {
  return {
    id: d.id,
    icon: d.icon,
    image: d.image,
    title: d.title[lang],
    short: d.short[lang],
    description: d.description[lang],
    highlights: d.highlights[lang],
    tags: d.tags[lang],
    groups: d.groups.map((g) => ({
      id: g.id,
      label: g.title[lang],
      procedures: g.procedures.map((p, i) => ({
        id: p.id,
        title: p.title[lang],
        description: p.description[lang],
        stay: p.stay[lang],
        recovery: p.recovery[lang],
        // The first procedure of each sub-specialty keeps the sub-specialty's hero image
        image: i === 0 ? g.image : (p.image ?? `/images/procedures/${p.id}.webp`),
      })),
    })),
  };
}

function childrenOf(rows: ServiceRow[]): Map<string | null, ServiceRow[]> {
  const map = new Map<string | null, ServiceRow[]>();
  for (const row of rows) {
    const key = row.parent_id ?? null;
    map.set(key, [...(map.get(key) ?? []), row]);
  }
  for (const list of map.values()) list.sort((a, b) => a.sort_order - b.sort_order);
  return map;
}

function procedureFromRow(row: ServiceRow, lang: Locale, image: string): ProcedureView {
  return {
    id: row.slug,
    title: tx(row, 'title', lang) ?? '',
    description: tx(row, 'short_desc', lang) ?? tx(row, 'full_desc', lang) ?? '',
    stay: tx(row.extra_json, 'stay', lang) ?? '',
    recovery: tx(row.extra_json, 'recovery', lang) ?? '',
    image,
  };
}

/** Tree of `services` rows (department → sub-specialty → procedure) → department views. */
export function departmentViewsFromRows(rows: ServiceRow[], lang: Locale): DepartmentView[] {
  const tree = childrenOf(rows);
  return (tree.get(null) ?? []).map((root) => {
    const rootImage = plain(root, 'image_url') ?? '';
    const groups: GroupView[] = [];

    for (const child of tree.get(root.id) ?? []) {
      // A sub-specialty without procedures yet is not shown
      const grandchildren = tree.get(child.id) ?? [];
      if (grandchildren.length === 0) continue;
      const groupImage = plain(child, 'image_url') ?? rootImage;
      groups.push({
        id: child.slug,
        label: tx(child, 'title', lang) ?? '',
        procedures: grandchildren.map((p, i) => procedureFromRow(p, lang, plain(p, 'image_url') ?? (i === 0 ? groupImage : rootImage))),
      });
    }

    return {
      id: root.slug,
      icon: asIconKey(root.extra_json?.icon),
      image: rootImage,
      title: tx(root, 'title', lang) ?? '',
      short: tx(root, 'short_desc', lang) ?? '',
      description: tx(root, 'full_desc', lang) ?? tx(root, 'short_desc', lang) ?? '',
      highlights: txList(root.extra_json, 'highlights', lang) ?? [],
      tags: txList(root.extra_json, 'tags', lang) ?? [],
      groups,
    };
  });
}

/** Rows flagged "show on home" → the featured panels (linked to their department section). */
export function featuredFromRows(rows: ServiceRow[], lang: Locale): FeaturedView[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const rootOf = (row: ServiceRow): ServiceRow => {
    let current = row;
    for (let guard = 0; current.parent_id && guard < 10; guard++) {
      const parent = byId.get(current.parent_id);
      if (!parent) break;
      current = parent;
    }
    return current;
  };
  return rows
    .filter((r) => r.is_featured_home)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => {
      const root = rootOf(row);
      return {
        id: row.slug,
        departmentId: root.slug,
        image: plain(row, 'image_url') ?? plain(root, 'image_url') ?? '',
        title: tx(row, 'title', lang) ?? '',
        description: tx(row, 'short_desc', lang) ?? tx(row, 'full_desc', lang) ?? '',
        tag: tx(root, 'title', lang) ?? '',
      };
    });
}

/** Department filter pills (articles / videos) from service rows. */
export function departmentFiltersFromRows(rows: ServiceRow[], lang: Locale): { key: string; label: string }[] {
  return rows
    .filter((r) => !r.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((r) => ({ key: r.slug, label: tx(r, 'title', lang) ?? r.slug }));
}

// ─── Videos ─────────────────────────────────────────────────────────────────

export interface VideoView {
  id: string;
  /** YouTube id (embed on click). */
  youtubeId?: string;
  /** Uploaded MP4/WebM (plays inline on click). */
  videoUrl?: string;
  thumbnail: string;
  duration: string;
  title: string;
  topic: string;
  categoryKey: string;
  orientation: 'vertical' | 'horizontal';
}

export function videoView(video: VideoItem, lang: Locale, orientation: VideoView['orientation'] = 'vertical'): VideoView {
  return {
    id: video.id,
    youtubeId: video.youtubeId || undefined,
    thumbnail: video.thumbnail,
    duration: video.duration,
    title: video.title[lang],
    topic: video.topic[lang],
    categoryKey: video.category ?? '',
    orientation,
  };
}

export function videoViewFromRow(row: VideoRow, lang: Locale): VideoView {
  return {
    id: row.id,
    youtubeId: youtubeId(row.youtube_url),
    videoUrl: plain(row, 'video_file_url'),
    thumbnail: row.thumbnail_url,
    duration: row.duration ?? '',
    title: tx(row, 'title', lang) ?? '',
    topic: tx(row, 'topic', lang) ?? '',
    categoryKey: row.department ?? '',
    orientation: row.orientation === 'horizontal' ? 'horizontal' : 'vertical',
  };
}

/**
 * A section's own film as a playable video view: `extra_json.video_url` (uploaded file) or
 * `extra_json.youtube_url`, plus `video_thumbnail_url`.
 */
export function sectionVideo(
  fallback: VideoView,
  extra: { video_url?: unknown; youtube_url?: unknown; video_thumbnail_url?: unknown } | undefined,
  title?: string,
): VideoView {
  const file = present(extra?.video_url) ? extra.video_url.trim() : '';
  const yt = youtubeId(present(extra?.youtube_url) ? extra.youtube_url : file);
  const thumb = present(extra?.video_thumbnail_url) ? extra.video_thumbnail_url.trim() : '';
  if (!file && !yt && !thumb && !title) return fallback;
  const fileIsYoutube = Boolean(file && youtubeId(file));
  return {
    ...fallback,
    title: title ?? fallback.title,
    thumbnail: thumb || fallback.thumbnail,
    ...(file && !fileIsYoutube ? { videoUrl: file, youtubeId: undefined } : yt ? { youtubeId: yt, videoUrl: undefined } : {}),
  };
}

/** Where a section's film opens when linked (watch page / file), or undefined. */
export function sectionVideoHref(extra: { video_url?: unknown; youtube_url?: unknown } | undefined): string | undefined {
  const file = present(extra?.video_url) ? extra.video_url.trim() : '';
  const yt = youtubeId(present(extra?.youtube_url) ? extra.youtube_url : file);
  if (file && !youtubeId(file)) return file;
  return yt ? `https://www.youtube.com/watch?v=${yt}` : undefined;
}

// ─── Articles ───────────────────────────────────────────────────────────────

export interface ArticleCardView {
  slug: string;
  href: string;
  image: string;
  imageAlt: string;
  category: string;
  categoryKey: string;
  title: string;
  excerpt: string;
  readTimeLabel: string;
  dateLabel: string;
  dateIso: string;
}

/** Templates needed to label a card (taken from the dictionary on the server). */
export interface ArticleCardLabels {
  coverAlt: string;
  minRead: string;
  intl: string;
}

export function articleCard(
  article: Article,
  lang: Locale,
  labels: ArticleCardLabels,
  categoryLabel: string,
): ArticleCardView {
  return {
    slug: article.slug,
    href: `/${lang}/articles/${article.slug}/`,
    image: article.image,
    imageAlt: t(labels.coverAlt, { title: article.title[lang] }),
    category: article.categoryLabel?.[lang] || categoryLabel,
    categoryKey: article.category,
    title: article.title[lang],
    excerpt: article.excerpt[lang],
    readTimeLabel: t(labels.minRead, { n: article.readTime }),
    dateLabel: formatDate(article.publishedAt, labels.intl),
    dateIso: article.publishedAt,
  };
}

/**
 * Article body text → sections. A line starting with "## " opens a new section; paragraphs are
 * separated by blank lines. Text before the first heading becomes an untitled section.
 */
export function parseArticleBody(text: string | undefined | null): ArticleSection[] {
  const sections: ArticleSection[] = [];
  let current: { heading: string; lines: string[] } | null = null;
  const flush = () => {
    if (!current) return;
    const body = current.lines.join('\n').trim();
    if (current.heading || body) sections.push({ heading: current.heading, text: body });
  };
  for (const line of (text ?? '').split(/\r?\n/)) {
    // "## title" (the space is optional: "##title" works too)
    const heading = line.match(/^\s*#{2,3}\s*(\S.*)$/);
    if (heading) {
      flush();
      current = { heading: heading[1]!.trim(), lines: [] };
    } else {
      current ??= { heading: '', lines: [] };
      current.lines.push(line);
    }
  }
  flush();
  return sections;
}

/** Inverse of parseArticleBody (used when importing the built-in articles). */
export function serializeArticleBody(sections: ArticleSection[]): string {
  return sections.map((s) => (s.heading ? `## ${s.heading}\n\n${s.text}` : s.text)).join('\n\n');
}

/** A Supabase article row → the site's bilingual Article model. */
export function articleFromRow(row: ArticleRow): Article {
  const published = (row.published_at ?? '').slice(0, 10) || new Date().toISOString().slice(0, 10);
  const updated = (row.updated_at ?? '').slice(0, 10) || published;
  return {
    slug: row.slug,
    category: (row.department || '') as DepartmentId,
    categoryLabel: { ar: row.category_ar ?? '', en: row.category_en ?? '' },
    image: row.cover_image_url || '/images/og/og-cover.jpg',
    publishedAt: published,
    updatedAt: updated < published ? published : updated,
    readTime: row.read_time || 5,
    featured: row.is_hero_featured,
    homeFeatured: row.is_home_featured,
    title: { ar: row.title_ar ?? '', en: row.title_en ?? '' },
    excerpt: { ar: row.excerpt_ar ?? '', en: row.excerpt_en ?? '' },
    body: { ar: parseArticleBody(row.content_ar), en: parseArticleBody(row.content_en) },
    takeaways: { ar: splitLines(row.takeaways_ar), en: splitLines(row.takeaways_en) },
  };
}

// ─── Reviews & FAQs ─────────────────────────────────────────────────────────

export interface ReviewView {
  id: string;
  name: string;
  procedure: string;
  rating: number;
  text: string;
}

export function reviewView(review: Review, lang: Locale): ReviewView {
  return { id: review.id, name: review.name[lang], procedure: review.procedure[lang], rating: review.rating, text: review.text[lang] };
}

export function reviewViewFromRow(row: ReviewRow, lang: Locale): ReviewView {
  return {
    id: row.id,
    name: tx(row, 'patient_name', lang) ?? '',
    procedure: tx(row, 'procedure', lang) ?? '',
    rating: Math.min(5, Math.max(1, Math.round(row.rating || 5))),
    text: tx(row, 'review', lang) ?? '',
  };
}

export interface FaqView {
  id: string;
  question: string;
  answer: string;
}

export function faqViewFromRow(row: FaqRow, lang: Locale): FaqView {
  return { id: row.id, question: tx(row, 'question', lang) ?? '', answer: tx(row, 'answer', lang) ?? '' };
}
