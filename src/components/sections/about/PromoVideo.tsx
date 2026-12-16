'use client';

import { useEffect, useState } from 'react';
import { t } from '@/lib/format';
import { useCms } from '@/lib/cms/CmsProvider';
import { useSection } from '@/lib/cms/hooks';
import { tx } from '@/lib/cms/text';
import { sectionVideo, type VideoView } from '@/lib/cms/views';
import { GlassCard } from '@/components/shared/glass/GlassCard';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { VideoFacade } from '@/components/shared/VideoFacade';

/** Anchor id other pages link to, to land here and autoplay (e.g. the home page's intro film). */
export const PROMO_VIDEO_ANCHOR = 'intro-video';

interface PromoVideoProps {
  title: string;
  video: VideoView;
  channelHref: string;
  labels: { play: string; fallback: string; close: string };
}

/**
 * The promo film in a contained frame: a glass mat around the video that tilts in 3D.
 * CMS: page_sections "about_promo" (title + extra_json.video_url / video_thumbnail_url).
 */
export function PromoVideo({ title, video: builtIn, channelHref, labels }: PromoVideoProps) {
  const { lang } = useCms();
  const section = useSection('about_promo');
  const video = sectionVideo(builtIn, section?.extra_json, tx(section, 'title', lang));
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (window.location.hash === `#${PROMO_VIDEO_ANCHOR}`) setAutoPlay(true);
  }, []);

  return (
    <section id={PROMO_VIDEO_ANCHOR} className="section-y scroll-mt-24 bg-white">
      <GlassStage tone="light" layout="c" />
      <div className="container-x">
        <Reveal>
          <SectionHeading align="split" cms="about_promo" title={title} />
        </Reveal>

        <div className="mx-auto mt-12 max-w-5xl lg:mt-14">
          <GlassCard tone="light" maxTilt={5} contentClassName="p-2.5 sm:p-4">
            <VideoFacade
              key={video.videoUrl ?? video.youtubeId ?? video.id}
              video={video}
              orientation="landscape"
              playLabel={t(labels.play, { title: video.title })}
              fallbackHref={channelHref}
              fallbackLabel={t(labels.fallback, { title: video.title })}
              closeLabel={labels.close}
              className="[transform:translateZ(24px)]"
              sizes="(min-width: 1024px) 64rem, 100vw"
              autoPlay={autoPlay}
            />
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
