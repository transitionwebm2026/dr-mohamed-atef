import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BadgeCheck, CalendarCheck } from 'lucide-react';
import { isLocale, type Locale } from '@/i18n/config';
import { getDictionary, t } from '@/dictionaries';
import { heroImages, doctorPortrait } from '@/data/media';
import { doctor } from '@/data/doctor';
import type { Article } from '@/data/types';
import { buildPageMetadata } from '@/lib/seo';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';
import { articleSchema } from '@/lib/schema';
import { ARTICLE_SHELL_SLUG, buildArticle, buildArticles } from '@/lib/cms/build-content';
import { articleCardLabels, categoryLabels, toArticleCard } from '@/lib/localize';
import { articlePath, localizedPath, routes } from '@/lib/routes';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { headingClass } from '@/components/shared/SectionHeading';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';
import {
  ArticleContent,
  ArticleHeroMeta,
  ArticleLiveProvider,
  ArticleRelated,
  ArticleText,
  ArticleWhatsApp,
  type ArticleDetailLabels,
} from '@/components/sections/articles/ArticleLive';

type ArticleParams = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

/**
 * Every article known at build time gets a real, indexable page. The extra "view" page is a
 * client-rendered shell: public/.htaccess serves it for any /<lang>/articles/<slug>/ that has
 * no folder yet — i.e. articles published in the dashboard after the last build.
 */
export function generateStaticParams() {
  return [...buildArticles().map((a) => ({ slug: a.slug })), { slug: ARTICLE_SHELL_SLUG }];
}

async function resolve(params: ArticleParams['params']): Promise<{ lang: Locale; article: Article | null }> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  if (slug === ARTICLE_SHELL_SLUG) return { lang, article: null };
  const article = buildArticle(slug);
  if (!article) notFound();
  return { lang, article };
}

export async function generateMetadata({ params }: ArticleParams): Promise<Metadata> {
  const { lang, article } = await resolve(params);
  const dict = getDictionary(lang);
  if (!article) {
    return { title: dict.nav.articles, robots: { index: false, follow: true } };
  }
  return buildPageMetadata({
    lang,
    path: articlePath(article.slug),
    title: article.title[lang],
    description: article.excerpt[lang],
    type: 'article',
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    image: {
      src: article.image,
      width: 1280,
      height: 800,
      alt: t(dict.articles.detail.coverAlt, { title: article.title[lang] }),
    },
  });
}

export default async function ArticlePage({ params }: ArticleParams) {
  const { lang, article } = await resolve(params);
  const dict = getDictionary(lang);
  const copy = dict.articles.detail;
  const cardLabels = articleCardLabels(lang, dict);
  const crumbs = buildBreadcrumbs(lang, dict, [
    { label: dict.nav.articles, path: routes.articles },
    ...(article ? [{ label: article.title[lang], path: articlePath(article.slug) }] : []),
  ]);

  const all = buildArticles();
  const related = article
    ? [
        ...all.filter((a) => a.slug !== article.slug && a.category === article.category),
        ...all.filter((a) => a.slug !== article.slug && a.category !== article.category),
      ]
        .slice(0, 3)
        .map((a) => toArticleCard(a, lang, dict))
    : [];

  const labels: ArticleDetailLabels = {
    ...cardLabels,
    updated: copy.updated,
    takeaways: copy.takeaways,
    disclaimer: copy.disclaimer,
    reviewedBy: copy.reviewedBy,
    notFound: copy.notFound,
    loading: copy.loading,
  };

  return (
    <ArticleLiveProvider slug={article?.slug} article={article} labels={labels}>
      <UnifiedHero
        lang={lang}
        image={heroImages.articles}
        title={<ArticleText field="title" />}
        subtitle={<ArticleText field="excerpt" />}
        breadcrumbs={[...crumbs.items.slice(0, 2), { label: <ArticleText field="title" /> }]}
        breadcrumbLabel={dict.common.breadcrumb}
        compact
        ctas={[
          {
            label: dict.common.bookConsultation,
            href: `${localizedPath(lang, routes.contact)}#booking`,
            icon: <CalendarCheck aria-hidden="true" className="size-5" />,
          },
          { label: copy.backToArticles, href: localizedPath(lang, routes.articles) },
        ]}
      >
        <ArticleHeroMeta />
      </UnifiedHero>

      <div className="section-y bg-white">
        <div className="container-x grid gap-12 lg:grid-cols-12 lg:gap-16">
          <article className="lg:col-span-8">
            <ArticleContent />
          </article>

          <aside className="lg:col-span-4">
            {/* Author rail — dark panel with an arched portrait */}
            <div className="rounded-[1.75rem] bg-ink p-7 text-white lg:sticky lg:top-28">
              <div className="flex items-center gap-4">
                <img
                  src={doctorPortrait.src}
                  alt=""
                  width={96}
                  height={96}
                  loading="lazy"
                  decoding="async"
                  className="arch h-20 w-16 shrink-0 object-cover object-top [--arch-top:40%]"
                />
                <div>
                  <p className="font-display text-lg font-semibold">{doctor.name[lang]}</p>
                  <p className="mt-1 text-sm leading-relaxed text-gold">{doctor.title[lang]}</p>
                </div>
              </div>
              <p className="mt-6 flex items-center gap-2 border-t border-white/15 pt-5 text-sm font-bold text-white/80">
                <BadgeCheck aria-hidden="true" className="size-4 text-gold" />
                {copy.reviewedBy}
              </p>
              <div className="mt-6 grid gap-3">
                <ButtonLink href={`${localizedPath(lang, routes.contact)}#booking`} className="w-full" icon={<CalendarCheck />}>
                  {dict.common.bookConsultation}
                </ButtonLink>
                <ArticleWhatsApp label={dict.common.whatsapp} prefix={dict.common.askMessage} />
              </div>
            </div>
          </aside>
        </div>
      </div>

      <section className="section-y bg-paper">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className={headingClass}>{copy.related}</h2>
            <ButtonLink href={localizedPath(lang, routes.articles)} variant="outline">
              {copy.backToArticles}
            </ButtonLink>
          </div>
          <ArticleRelated builtIn={related} readLabel={dict.common.readArticle} cardLabels={cardLabels} categoryLabels={categoryLabels(lang)} />
        </div>
      </section>

      <PageCtaBanner lang={lang} dict={dict} copy={dict.articles.cta} page="articles" />
      {article ? <JsonLd data={articleSchema(article, lang)} /> : null}
      {article ? <JsonLd data={crumbs.schema} /> : null}
    </ArticleLiveProvider>
  );
}
