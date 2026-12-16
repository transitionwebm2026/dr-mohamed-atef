import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { resolveLocale, type LangParams } from '@/i18n/server';
import { getDictionary } from '@/dictionaries';
import { videoChannel } from '@/config/site';
import { doctorPortrait, heroImages } from '@/data/media';
import { homeStats } from '@/data/doctor';
import { departments } from '@/data/services';
import { promoVideo } from '@/data/videos';
import { buildPageMetadata } from '@/lib/seo';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';
import { departmentView, videoView } from '@/lib/cms/views';
import { localizedPath, routes } from '@/lib/routes';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { DoctorWord } from '@/components/sections/about/DoctorWord';
import { CareerTimeline } from '@/components/sections/about/CareerTimeline';
import { PromoVideo } from '@/components/sections/about/PromoVideo';
import { Expertise } from '@/components/sections/about/Expertise';
import { Certifications } from '@/components/sections/about/Certifications';
import { StatsSection } from '@/components/sections/shared/StatsSection';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await resolveLocale(params);
  const { meta } = getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: routes.about,
    title: meta.pages.about.title,
    description: meta.pages.about.description,
  });
}

export default async function AboutPage({ params }: LangParams) {
  const lang = await resolveLocale(params);
  const dict = getDictionary(lang);
  const hero = dict.hero.about;
  const crumbs = buildBreadcrumbs(lang, dict, [{ label: dict.nav.about, path: routes.about }]);
  const servicesHref = localizedPath(lang, routes.services);

  return (
    <>
      <UnifiedHero
        lang={lang}
        cms="hero_about"
        image={heroImages.about}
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
          { label: dict.common.ourServices, href: servicesHref },
        ]}
      />
      <DoctorWord lang={lang} copy={dict.about.word} portrait={doctorPortrait} />
      <CareerTimeline lang={lang} dict={dict} />
      <PromoVideo
        title={dict.about.promo.title}
        video={videoView(promoVideo, lang, 'horizontal')}
        channelHref={videoChannel}
        labels={{ play: dict.common.playVideo, fallback: dict.common.openOnYoutube, close: dict.common.close }}
      />
      <Expertise
        copy={dict.about.expertise}
        servicesHref={servicesHref}
        departments={departments.map((d) => ({ ...departmentView(d, lang), groups: [] }))}
      />
      <Certifications lang={lang} dict={dict} />
      <StatsSection
        lang={lang}
        stats={homeStats}
        variant="cards"
        cms="about_achievements"
        title={dict.about.achievements.title}
        description={dict.about.achievements.description}
      />
      <PageCtaBanner lang={lang} dict={dict} copy={dict.about.cta} page="about" />
      <JsonLd data={crumbs.schema} />
    </>
  );
}
