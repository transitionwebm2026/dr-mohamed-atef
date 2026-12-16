import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { resolveLocale, type LangParams } from '@/i18n/server';
import { getDictionary } from '@/dictionaries';
import { videoChannel } from '@/config/site';
import { heroImages } from '@/data/media';
import { departmentFilters } from '@/data/services';
import { shortVideos } from '@/data/videos';
import { buildPageMetadata } from '@/lib/seo';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';
import { videoView } from '@/lib/cms/views';
import { localizedPath, routes } from '@/lib/routes';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';
import { VideosExplorer } from '@/components/sections/videos/VideosExplorer';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await resolveLocale(params);
  const { meta } = getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: routes.videos,
    title: meta.pages.videos.title,
    description: meta.pages.videos.description,
  });
}

export default async function VideosPage({ params }: LangParams) {
  const lang = await resolveLocale(params);
  const dict = getDictionary(lang);
  const hero = dict.hero.videos;
  const copy = dict.videos.grid;
  const crumbs = buildBreadcrumbs(lang, dict, [{ label: dict.nav.videos, path: routes.videos }]);

  return (
    <>
      <UnifiedHero
        lang={lang}
        cms="hero_videos"
        image={heroImages.videos}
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
          { label: dict.common.ourServices, href: localizedPath(lang, routes.services) },
        ]}
      />

      <section className="section-y bg-white">
        <div className="container-x">
          <Reveal>
            <SectionHeading align="split" cms="videos_grid" title={copy.title} description={copy.description} />
          </Reveal>
          <Reveal className="mt-10" delay={0.08}>
            <VideosExplorer
              videos={shortVideos.map((v) => videoView(v, lang))}
              categories={departmentFilters(lang)}
              fallbackHref={videoChannel}
              labels={{
                all: copy.all,
                filter: copy.filterLabel,
                empty: copy.empty,
                play: dict.common.playVideo,
                fallback: dict.common.openOnYoutube,
                close: dict.common.close,
              }}
            />
          </Reveal>
        </div>
      </section>

      <PageCtaBanner lang={lang} dict={dict} copy={dict.videos.cta} page="videos" />
      <JsonLd data={crumbs.schema} />
    </>
  );
}
