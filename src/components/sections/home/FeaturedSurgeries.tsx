'use client';

import type { Dictionary } from '@/dictionaries';
import { useFeatured } from '@/lib/cms/live';
import { LiveText } from '@/lib/cms/LiveText';
import type { FeaturedView } from '@/lib/cms/views';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { FeaturedPanels } from './FeaturedPanels';

interface FeaturedSurgeriesProps {
  copy: Dictionary['home']['featured'];
  servicesHref: string;
  /** Built-in panels (src/data/services.ts → featuredSurgeries). */
  items: FeaturedView[];
}

/** Home "featured surgeries" — CMS: services flagged "عرض في الرئيسية" + page_sections "home_featured". */
export function FeaturedSurgeries({ copy, servicesHref, items: builtIn }: FeaturedSurgeriesProps) {
  const items = useFeatured(builtIn);

  return (
    <section className="section-y bg-paper">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="split"
            cms="home_featured"
            title={copy.title}
            description={copy.description}
            action={
              <ButtonLink href={servicesHref}>
                <LiveText s="home_featured" f="cta_primary">
                  {copy.cta}
                </LiveText>
              </ButtonLink>
            }
          />
        </Reveal>

        <Reveal className="mt-14 lg:mt-16" delay={0.08}>
          <FeaturedPanels items={items.map((item) => ({ ...item, href: `${servicesHref}#${item.departmentId}` }))} />
        </Reveal>
      </div>
    </section>
  );
}
