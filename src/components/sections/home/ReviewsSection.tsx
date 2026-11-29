'use client';

import { t } from '@/lib/format';
import { useReviewViews } from '@/lib/cms/live';
import { LiveText } from '@/lib/cms/LiveText';
import type { ReviewView } from '@/lib/cms/views';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { ReviewsSlider, type ReviewsSliderLabels } from './ReviewsSlider';

interface ReviewsSectionProps {
  copy: { title: string; description: string; viewAll: string };
  reviewsHref: string;
  dir: 'rtl' | 'ltr';
  reviews: ReviewView[];
  labels: Omit<ReviewsSliderLabels, 'ratings'> & { rating: string };
}

/** Home reviews slider — CMS: reviews flagged "عرض في الرئيسية" (sorted) + page_sections "home_reviews". */
export function ReviewsSection({ copy, reviewsHref, dir, reviews: builtIn, labels }: ReviewsSectionProps) {
  const items = useReviewViews(builtIn, 'home').slice(0, 9);
  const { rating, ...sliderLabels } = labels;

  return (
    <section className="section-y bg-paper">
      <GlassStage tone="light" layout="c" />
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="split"
            cms="home_reviews"
            title={copy.title}
            description={copy.description}
            action={
              <ButtonLink href={reviewsHref} variant="outline">
                <LiveText s="home_reviews" f="cta_primary">
                  {copy.viewAll}
                </LiveText>
              </ButtonLink>
            }
          />
        </Reveal>
        <Reveal className="mt-14 lg:mt-16" delay={0.1}>
          <ReviewsSlider
            key={items.map((r) => r.id).join()}
            reviews={items}
            dir={dir}
            labels={{ ...sliderLabels, ratings: items.map((r) => t(rating, { n: r.rating })) }}
          />
        </Reveal>
      </div>
    </section>
  );
}
