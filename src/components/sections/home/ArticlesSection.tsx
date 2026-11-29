'use client';

import { useArticleCardMapper, useArticleRows } from '@/lib/cms/live';
import { LiveText } from '@/lib/cms/LiveText';
import type { ArticleCardLabels, ArticleCardView } from '@/lib/cms/views';
import { ArticleCard } from '@/components/shared/ArticleCard';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { GlassCard } from '@/components/shared/glass/GlassCard';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';

interface ArticlesSectionProps {
  copy: { title: string; description: string; viewAll: string; read: string };
  articlesHref: string;
  /** Built-in cards: the four newest articles. */
  articles: ArticleCardView[];
  cardLabels: ArticleCardLabels;
  categoryLabels: Record<string, string>;
}

/**
 * Latest reading on glass: one lead article large, the next ones as compact glass rows.
 * CMS: articles flagged "عرض في الرئيسية" (else the newest) + page_sections "home_articles".
 */
export function ArticlesSection({ copy, articlesHref, articles: builtIn, cardLabels, categoryLabels }: ArticlesSectionProps) {
  const rows = useArticleRows();
  const toCard = useArticleCardMapper(cardLabels, categoryLabels);
  let cards = builtIn;
  if (rows) {
    const flagged = rows.filter((r) => r.is_home_featured);
    cards = [...flagged, ...rows.filter((r) => !r.is_home_featured)].slice(0, 4).map(toCard);
  }
  const [lead, ...rest] = cards;

  return (
    <section className="section-y bg-paper">
      <GlassStage tone="light" layout="c" />
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="split"
            cms="home_articles"
            title={copy.title}
            description={copy.description}
            action={
              <ButtonLink href={articlesHref} variant="outline">
                <LiveText s="home_articles" f="cta_primary">
                  {copy.viewAll}
                </LiveText>
              </ButtonLink>
            }
          />
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-12 lg:gap-8">
          {lead ? (
            <div className="lg:col-span-7">
              <GlassCard tone="light" maxTilt={6} contentClassName="p-3 pb-7 sm:p-4 sm:pb-8">
                <ArticleCard
                  article={lead}
                  readLabel={copy.read}
                  className="[&_h3]:text-xl [&_h3]:leading-[1.6] sm:[&_h3]:text-2xl [&>div:last-child]:px-3"
                />
              </GlassCard>
            </div>
          ) : null}
          <ul className="grid content-start gap-5 lg:col-span-5">
            {rest.map((article, i) => (
              <li key={article.slug}>
                <GlassCard tone="light" gold={i === 0} maxTilt={7} delay={0.08 + i * 0.08} radius="rounded-[1.75rem]" contentClassName="px-5 sm:px-6">
                  <ArticleCard article={article} readLabel={copy.read} layout="row" className="py-5" />
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
