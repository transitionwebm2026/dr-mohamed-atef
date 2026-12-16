'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BadgeCheck, CalendarDays, CircleAlert, Clock, Lightbulb } from 'lucide-react';
import { t } from '@/lib/format';
import { useCms } from '@/lib/cms/CmsProvider';
import { useContact, useSection } from '@/lib/cms/hooks';
import { useArticleCardMapper, useArticleRows } from '@/lib/cms/live';
import { plain } from '@/lib/cms/text';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { articleFromRow, type ArticleCardLabels, type ArticleCardView } from '@/lib/cms/views';
import type { Article } from '@/data/types';
import type { ArticleRow } from '@/lib/supabase/types';
import { formatDate } from '@/lib/utils';
import { ArticleCard } from '@/components/shared/ArticleCard';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { GoldCheck } from '@/components/shared/GoldCheck';
import { Reveal } from '@/components/shared/Reveal';
import { WhatsAppIcon } from '@/components/shared/BrandIcons';

/**
 * Article detail, live. The server renders the article it knows about (built-in or the build
 * snapshot); in the browser the latest version is fetched from Supabase by slug.
 * With `slug` omitted this is the "shell" page that .htaccess serves for articles published
 * after the last build: the slug is read from the address bar and everything renders here.
 */

export interface ArticleDetailLabels extends ArticleCardLabels {
  updated: string;
  takeaways: string;
  disclaimer: string;
  reviewedBy: string;
  notFound: string;
  loading: string;
}

type Status = 'ready' | 'loading' | 'missing';

interface ArticleContextValue {
  article: Article | null;
  status: Status;
  labels: ArticleDetailLabels;
}

const ArticleContext = createContext<ArticleContextValue | null>(null);

function useArticle(): ArticleContextValue {
  const value = useContext(ArticleContext);
  if (!value) throw new Error('ArticleLive components must be used inside <ArticleLiveProvider>');
  return value;
}

/** Slug from /ar/articles/<slug>/ */
function slugFromLocation(): string {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const i = parts.indexOf('articles');
  return decodeURIComponent(parts[i + 1] ?? '');
}

export function ArticleLiveProvider({
  slug: knownSlug,
  article: builtIn,
  labels,
  children,
}: {
  slug?: string;
  article: Article | null;
  labels: ArticleDetailLabels;
  children: ReactNode;
}) {
  const [slug, setSlug] = useState(knownSlug ?? '');
  const [full, setFull] = useState<Article | null>(builtIn);
  const [fetched, setFetched] = useState(false);
  const [status, setStatus] = useState<Status>(builtIn ? 'ready' : 'loading');
  const rows = useArticleRows();
  const { lang } = useCms();

  useEffect(() => {
    if (!knownSlug) setSlug(slugFromLocation());
  }, [knownSlug]);

  // Latest full body from Supabase
  useEffect(() => {
    if (!slug) return;
    if (!isSupabaseConfigured) {
      if (!builtIn) setStatus('missing');
      return;
    }
    let cancelled = false;
    import('@/lib/supabase/public')
      .then(({ fetchArticle }) => fetchArticle(slug))
      .then((row: ArticleRow | null) => {
        if (cancelled) return;
        if (row) {
          setFull(articleFromRow(row));
          setFetched(true);
          setStatus('ready');
        } else if (!builtIn) {
          setStatus('missing');
        }
      })
      .catch(() => {
        if (!cancelled && !builtIn) setStatus('missing');
      });
    return () => {
      cancelled = true;
    };
  }, [slug, builtIn]);

  // Title / excerpt / cover from the site-wide bundle arrive first — use them meanwhile
  const metaRow = rows?.find((r) => r.slug === slug);
  const article = useMemo<Article | null>(() => {
    if (fetched || !metaRow) return full;
    const meta = articleFromRow(metaRow);
    // Bundle rows carry no body — keep the one we have (built-in / fetched) until the fetch lands
    return full ? { ...full, ...meta, body: full.body, takeaways: full.takeaways } : meta;
  }, [fetched, metaRow, full]);

  // The shell page has a generic <title> — name the tab after the article once known
  useEffect(() => {
    if (!knownSlug && article) document.title = article.title[lang];
  }, [knownSlug, article, lang]);

  return <ArticleContext.Provider value={{ article, status, labels }}>{children}</ArticleContext.Provider>;
}

export function ArticleText({ field, fallback }: { field: 'title' | 'excerpt'; fallback?: ReactNode }) {
  const { article, status, labels } = useArticle();
  const { lang } = useCms();
  if (article) return <>{article[field][lang]}</>;
  if (field === 'title') return <>{status === 'missing' ? labels.notFound : (fallback ?? labels.loading)}</>;
  return <>{fallback ?? ''}</>;
}

/** Author-rail photo — the doctor's real portrait, shared with the home page ("home_intro"). */
export function ArticleAuthorPhoto({ fallback }: { fallback: string }) {
  const section = useSection('home_intro');
  const src = plain(section, 'image_url') ?? fallback;
  return (
    <img
      src={src}
      alt=""
      width={96}
      height={96}
      loading="lazy"
      decoding="async"
      className="arch h-20 w-16 shrink-0 object-cover object-top [--arch-top:40%]"
    />
  );
}

export function ArticleHeroMeta() {
  const { article, labels } = useArticle();
  if (!article) return null;
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
      <li className="inline-flex items-center gap-1.5">
        <Clock aria-hidden="true" className="size-4 text-gold" />
        {t(labels.minRead, { n: article.readTime })}
      </li>
      <li className="inline-flex items-center gap-1.5">
        <CalendarDays aria-hidden="true" className="size-4 text-gold" />
        <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, labels.intl)}</time>
      </li>
      <li className="inline-flex items-center gap-1.5">
        <BadgeCheck aria-hidden="true" className="size-4 text-gold" />
        {labels.reviewedBy}
      </li>
    </ul>
  );
}

export function ArticleContent() {
  const { article, status, labels } = useArticle();
  const { lang } = useCms();

  if (!article) {
    return (
      <div className="grid min-h-[40vh] place-items-center rounded-[1.75rem] border border-dashed border-silver p-10 text-center text-ink-500">
        {status === 'missing' ? labels.notFound : <span className="animate-pulse">{labels.loading}</span>}
      </div>
    );
  }

  const title = article.title[lang];
  const takeaways = article.takeaways[lang];

  return (
    <>
      <Reveal>
        <div className="aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-paper">
          <img
            src={article.image}
            alt={t(labels.coverAlt, { title })}
            width={1280}
            height={800}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        </div>
      </Reveal>

      <div className="mt-12 space-y-10">
        {article.body[lang].map((section, i) => (
          <Reveal key={`${i}-${section.heading}`} delay={i === 0 ? 0 : 0.04}>
            <section>
              {section.heading ? (
                <h2 className="flex items-baseline gap-3 text-2xl leading-[1.5] font-extrabold text-ink sm:text-[1.7rem]">
                  <span aria-hidden="true" className="size-2.5 shrink-0 -translate-y-1 rounded-full bg-gold" />
                  {section.heading}
                </h2>
              ) : null}
              {section.text
                .split(/\r?\n\s*\r?\n/)
                .filter((p) => p.trim())
                .flatMap((p, j) =>
                  // A "## title" line left inside a paragraph is still a bold subtitle, never literal hashes
                  p
                    .split(/\r?\n/)
                    .reduce<{ sub: boolean; text: string }[]>((parts, line) => {
                      const m = line.match(/^\s*#{2,3}\s*(\S.*)$/);
                      if (m) parts.push({ sub: true, text: m[1]!.trim() });
                      else if (parts.length && !parts[parts.length - 1]!.sub) parts[parts.length - 1]!.text += `\n${line}`;
                      else parts.push({ sub: false, text: line });
                      return parts;
                    }, [])
                    .map((part, k) =>
                      part.sub ? (
                        <h3 key={`${j}-${k}`} className="mt-8 text-xl leading-[1.6] font-extrabold text-ink sm:text-2xl">
                          {part.text}
                        </h3>
                      ) : part.text.trim() ? (
                        <p key={`${j}-${k}`} className="mt-4 text-lg leading-[2.1] whitespace-pre-line text-ink-700">
                          {part.text.trim()}
                        </p>
                      ) : null,
                    ),
                )}
            </section>
          </Reveal>
        ))}
      </div>

      {takeaways.length > 0 ? (
        <Reveal className="mt-12">
          {/* Takeaways: a gold-tinted bubble, like a note handed over at the clinic */}
          <aside className="bubble bg-gold/15 p-7 sm:p-9">
            <h2 className="flex items-center gap-3 text-xl font-semibold text-ink">
              <span className="grid size-10 place-items-center rounded-full bg-gold text-ink">
                <Lightbulb aria-hidden="true" className="size-5" />
              </span>
              {labels.takeaways}
            </h2>
            <ul className="mt-6 grid gap-3">
              {takeaways.map((point) => (
                <li key={point} className="flex items-start gap-3 leading-loose text-ink-700">
                  <GoldCheck className="mt-1" />
                  {point}
                </li>
              ))}
            </ul>
          </aside>
        </Reveal>
      ) : null}

      <p className="mt-8 flex items-start gap-3 border-t border-ink/10 pt-6 text-sm leading-loose text-ink-500">
        <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0 text-ink-500" />
        {labels.disclaimer}
      </p>

      <p className="mt-6 text-xs text-ink-500">
        {labels.updated}: <time dateTime={article.updatedAt}>{formatDate(article.updatedAt, labels.intl)}</time>
      </p>
    </>
  );
}

/** "Ask about this article" on WhatsApp (number + message follow the CMS). */
export function ArticleWhatsApp({ label, prefix }: { label: string; prefix: string }) {
  const { article } = useArticle();
  const { lang } = useCms();
  const contact = useContact();
  return (
    <ButtonLink
      href={contact.whatsappUrl(`${prefix}${article?.title[lang] ?? ''}`)}
      external
      variant="ghost-light"
      className="w-full"
      icon={<WhatsAppIcon />}
    >
      {label}
    </ButtonLink>
  );
}

/** Related reading: same department first, then the newest others. */
export function ArticleRelated({
  builtIn,
  readLabel,
  cardLabels,
  categoryLabels,
}: {
  builtIn: ArticleCardView[];
  readLabel: string;
  cardLabels: ArticleCardLabels;
  categoryLabels: Record<string, string>;
}) {
  const { article } = useArticle();
  const rows = useArticleRows();
  const toCard = useArticleCardMapper(cardLabels, categoryLabels);
  let cards = builtIn;
  if (rows && article) {
    const others = rows.filter((r) => r.slug !== article.slug);
    cards = [...others.filter((r) => r.department === article.category), ...others.filter((r) => r.department !== article.category)]
      .slice(0, 3)
      .map(toCard);
  }
  if (cards.length === 0) return null;
  return (
    <ul className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, i) => (
        <Reveal as="li" variant="zoom" key={card.slug} delay={i * 0.08}>
          <ArticleCard article={card} readLabel={readLabel} />
        </Reveal>
      ))}
    </ul>
  );
}
