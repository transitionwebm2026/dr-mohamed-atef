'use client';

import { t } from '@/lib/format';
import { useLiveRows } from '@/lib/cms/hooks';
import { useCms } from '@/lib/cms/CmsProvider';
import { LiveText } from '@/lib/cms/LiveText';
import { videoViewFromRow, type VideoView } from '@/lib/cms/views';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { GlassCard } from '@/components/shared/glass/GlassCard';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { VideoFacade } from '@/components/shared/VideoFacade';

interface VideosSectionProps {
  copy: { title: string; description: string; viewAll: string };
  videosHref: string;
  /** Built-in reels (first three). */
  videos: VideoView[];
  channelHref: string;
  /** "Play video: {title}" / "Watch on our page: {title}" templates. */
  labels: { play: string; fallback: string; close: string };
}

/** Three arched 9:16 reels — CMS: vertical videos flagged "عرض في الرئيسية" + page_sections "home_videos". */
export function VideosSection({ copy, videosHref, videos: builtIn, channelHref, labels }: VideosSectionProps) {
  const rows = useLiveRows('videos');
  const { lang } = useCms();
  let videos = builtIn;
  if (rows) {
    const vertical = rows.filter((r) => r.orientation !== 'horizontal');
    const pool = vertical.length > 0 ? vertical : rows;
    const featured = pool.filter((r) => r.is_featured_home);
    videos = [...featured, ...pool.filter((r) => !r.is_featured_home)].slice(0, 3).map((r) => videoViewFromRow(r, lang));
  }

  return (
    <section className="section-y bg-white">
      <GlassStage tone="light" layout="b" />
      <div className="container-x">
        <Reveal>
          <SectionHeading
            align="split"
            cms="home_videos"
            title={copy.title}
            description={copy.description}
            action={
              <ButtonLink href={videosHref} variant="outline">
                <LiveText s="home_videos" f="cta_primary">
                  {copy.viewAll}
                </LiveText>
              </ButtonLink>
            }
          />
        </Reveal>

        {/* Arched reels. Phones/tablets: the three stacked one under another · md+: side by side,
            the middle one dropped */}
        <ul className="mt-14 flex flex-col items-center gap-8 md:mx-auto md:grid md:max-w-5xl md:grid-cols-3 md:items-start md:gap-8 md:pb-16">
          {videos.map((video, i) => (
            <Reveal
              as="li"
              variant="zoom"
              key={video.id}
              delay={i * 0.1}
              className={cn('w-full max-w-[19rem] md:max-w-none', i === 1 && 'md:translate-y-16')}
            >
              <GlassCard surface="none" radius="arch" enter={false} maxTilt={9}>
                <VideoFacade
                  video={video}
                  orientation="portrait"
                  playLabel={t(labels.play, { title: video.title })}
                  fallbackHref={channelHref}
                  fallbackLabel={t(labels.fallback, { title: video.title })}
                  closeLabel={labels.close}
                  className="shadow-[0_40px_70px_-35px_rgb(58_58_56/0.6)]"
                  sizes="(min-width: 768px) 30vw, 19rem"
                />
              </GlassCard>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
