import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { resolveLocale, type LangParams } from '@/i18n/server';
import { localeMeta } from '@/i18n/config';
import { getDictionary } from '@/dictionaries';
import { heroImages } from '@/data/media';
import { serviceFaqs } from '@/data/faqs';
import { departments } from '@/data/services';
import { buildPageMetadata } from '@/lib/seo';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';
import { faqSchema, servicesSchema } from '@/lib/schema';
import { departmentView } from '@/lib/cms/views';
import { localizedPath, routes } from '@/lib/routes';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { SpecialtyGrid } from '@/components/sections/services/SpecialtyGrid';
import { SpecialtyDetails } from '@/components/sections/services/SpecialtyDetails';
import { DevicesShowcase } from '@/components/sections/services/DevicesShowcase';
import { TreatmentMethod } from '@/components/sections/services/TreatmentMethod';
import { FaqSection } from '@/components/sections/shared/FaqSection';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await resolveLocale(params);
  const { meta } = getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: routes.services,
    title: meta.pages.services.title,
    description: meta.pages.services.description,
  });
}

export default async function ServicesPage({ params }: LangParams) {
  const lang = await resolveLocale(params);
  const dict = getDictionary(lang);
  const hero = dict.hero.services;
  const crumbs = buildBreadcrumbs(lang, dict, [{ label: dict.nav.services, path: routes.services }]);
  const page = dict.meta.pages.services;
  const views = departments.map((d) => departmentView(d, lang));

  return (
    <>
      <UnifiedHero
        lang={lang}
        cms="hero_services"
        image={heroImages.services}
        title={hero.title}
        accent={hero.accent}
        subtitle={hero.subtitle}
        breadcrumbs={crumbs.items}
        breadcrumbLabel={dict.common.breadcrumb}
        ctas={[
          {
            label: dict.common.bookConsultation,
            href: `${localizedPath(lang, routes.contact)}#booking`,
            icon: <CalendarCheck aria-hidden="true" className="size-5" />,
          },
          { label: dict.services.grid.jump, href: '#specialties' },
        ]}
      />
      <div id="specialties">
        {/* The grid only needs the cards — the full tree is passed once, to the details */}
        <SpecialtyGrid copy={dict.services.grid} departments={views.map((d) => ({ ...d, groups: [] }))} />
      </div>
      <SpecialtyDetails
        copy={dict.services.detail}
        contactHref={localizedPath(lang, routes.contact)}
        dir={localeMeta[lang].dir}
        departments={views}
      />
      <DevicesShowcase lang={lang} copy={dict.services.devices} />
      <TreatmentMethod lang={lang} copy={dict.services.method} />
      <FaqSection
        id="faq"
        className="section-y bg-paper"
        scope="services"
        cms="services_faq"
        faqs={serviceFaqs.map((f) => ({ id: f.id, question: f.question[lang], answer: f.answer[lang] }))}
        title={dict.services.faq.title}
        description={dict.services.faq.description}
        ask={{ label: dict.common.askOnWhatsapp, message: dict.common.askMessage }}
      />
      <PageCtaBanner lang={lang} dict={dict} copy={dict.services.cta} page="services" />
      <JsonLd data={servicesSchema(lang, page.title, page.description)} />
      <JsonLd data={faqSchema(serviceFaqs, lang)} />
      <JsonLd data={crumbs.schema} />
    </>
  );
}
