import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { resolveLocale, type LangParams } from '@/i18n/server';
import { localeMeta } from '@/i18n/config';
import { getDictionary } from '@/dictionaries';
import { videoChannel } from '@/config/site';
import { doctorPortrait, heroImages } from '@/data/media';
import { homeStats } from '@/data/doctor';
import { homeFaqs } from '@/data/faqs';
import { articles } from '@/data/articles';
import { reviews } from '@/data/reviews';
import { departmentTitles, featuredSurgeries } from '@/data/services';
import { introVideo, shortVideos } from '@/data/videos';
import { buildPageMetadata } from '@/lib/seo';
import { faqSchema } from '@/lib/schema';
import { articleCardLabels, categoryLabels, toArticleCard } from '@/lib/localize';
import { reviewView, videoView } from '@/lib/cms/views';
import { localizedPath, routes } from '@/lib/routes';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { IntroSection } from '@/components/sections/home/IntroSection';
import { FeaturedSurgeries } from '@/components/sections/home/FeaturedSurgeries';
import { WhyChoose } from '@/components/sections/home/WhyChoose';
import { PatientJourney } from '@/components/sections/home/PatientJourney';
import { ReviewsSection } from '@/components/sections/home/ReviewsSection';
import { VideosSection } from '@/components/sections/home/VideosSection';
import { ArticlesSection } from '@/components/sections/home/ArticlesSection';
import { StatsSection } from '@/components/sections/shared/StatsSection';
import { FaqSection } from '@/components/sections/shared/FaqSection';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await resolveLocale(params);
  const { meta } = getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: routes.home,
    title: meta.pages.home.title,
    description: meta.pages.home.description,
    absoluteTitle: true,
  });
}

export default async function HomePage({ params }: LangParams) {
  const lang = await resolveLocale(params);
  const dict = getDictionary(lang);
  const hero = dict.hero.home;
  const servicesHref = localizedPath(lang, routes.services);
  const latestArticles = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 4);

  return (
    <>
      <UnifiedHero
        lang={lang}
        cms="hero_home"
        image={heroImages.home}
        title={hero.title}
        accent={hero.accent}
        subtitle={hero.subtitle}
        ctas={[
          {
            label: dict.common.bookNow,
            href: `${localizedPath(lang, routes.contact)}#booking`,
            icon: <CalendarCheck aria-hidden="true" className="size-5" />,
          },
          { label: dict.common.ourServices, href: servicesHref },
        ]}
      />
      <IntroSection
        lang={lang}
        copy={dict.home.intro}
        portrait={{ ...doctorPortrait, alt: dict.about.word.portraitAlt }}
        years={homeStats.find((s) => s.id === 'years')}
        video={{
          title: introVideo.title[lang],
          duration: introVideo.duration,
          href: introVideo.youtubeId ? `https://www.youtube.com/watch?v=${introVideo.youtubeId}` : videoChannel,
        }}
        openLabel={dict.common.openOnYoutube}
      />
      <StatsSection lang={lang} stats={homeStats} variant="band" title={dict.home.stats.title} cms="home_stats" />
      <FeaturedSurgeries
        copy={dict.home.featured}
        servicesHref={servicesHref}
        items={featuredSurgeries.map((item) => ({
          id: item.id,
          departmentId: item.departmentId,
          image: item.image,
          title: item.title[lang],
          description: item.description[lang],
          tag: departmentTitles[item.departmentId][lang],
        }))}
      />
      <WhyChoose lang={lang} copy={dict.home.why} />
      <PatientJourney lang={lang} copy={dict.home.journey} />
      <ReviewsSection
        copy={{ ...dict.home.reviews, viewAll: dict.common.viewAllReviews }}
        reviewsHref={localizedPath(lang, routes.reviews)}
        dir={localeMeta[lang].dir}
        reviews={reviews.slice(0, 6).map((r) => reviewView(r, lang))}
        labels={{ ...dict.common.carousel, verified: dict.common.verifiedPatient, rating: dict.common.rating }}
      />
      <VideosSection
        copy={{ ...dict.home.videos, viewAll: dict.common.viewAllVideos }}
        videosHref={localizedPath(lang, routes.videos)}
        videos={shortVideos.slice(0, 3).map((v) => videoView(v, lang))}
        channelHref={videoChannel}
        labels={{ play: dict.common.playVideo, fallback: dict.common.openOnYoutube }}
      />
      <ArticlesSection
        copy={{ ...dict.home.articles, viewAll: dict.common.viewAllArticles, read: dict.common.readArticle }}
        articlesHref={localizedPath(lang, routes.articles)}
        articles={latestArticles.map((a) => toArticleCard(a, lang, dict))}
        cardLabels={articleCardLabels(lang, dict)}
        categoryLabels={categoryLabels(lang)}
      />
      <FaqSection
        scope="home"
        cms="home_faq"
        faqs={homeFaqs.map((f) => ({ id: f.id, question: f.question[lang], answer: f.answer[lang] }))}
        title={dict.home.faq.title}
        description={dict.home.faq.description}
        more={{ label: dict.home.faq.more, href: `${servicesHref}#faq` }}
        ask={{ label: dict.common.askOnWhatsapp, message: dict.common.askMessage }}
      />
      <PageCtaBanner lang={lang} dict={dict} copy={dict.home.cta} page="home" />
      <JsonLd data={faqSchema(homeFaqs, lang)} />
    </>
  );
}
