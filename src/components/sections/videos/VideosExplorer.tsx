'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { t } from '@/lib/format';
import { useDepartmentFilters, useVideoViews } from '@/lib/cms/live';
import type { VideoView } from '@/lib/cms/views';
import { FilterPills } from '@/components/shared/FilterPills';
import { VideoFacade } from '@/components/shared/VideoFacade';

interface VideosExplorerProps {
  /** Built-in videos — replaced by the CMS library (videos table) once live. */
  videos: VideoView[];
  /** The service departments, in order (live from the CMS when available). */
  categories: { key: string; label: string }[];
  fallbackHref: string;
  /** `play` / `fallback` are "{title}" templates. */
  labels: { all: string; filter: string; empty: string; play: string; fallback: string; close: string };
}

/**
 * Arched 9:16 reels with department filter pills; the middle column sits lower for a staggered
 * rhythm. Horizontal (16:9) films from the CMS follow in a wide two-column grid.
 */
export function VideosExplorer({ videos: builtIn, categories: builtInCategories, fallbackHref, labels }: VideosExplorerProps) {
  const videos = useVideoViews(builtIn);
  const categories = useDepartmentFilters(builtInCategories);
  const [active, setActive] = useState<string>('all');

  const pills = useMemo(
    () => [
      { key: 'all', label: labels.all, count: videos.length },
      ...categories
        .map((c) => ({ ...c, count: videos.filter((v) => v.categoryKey === c.key).length }))
        .filter((c) => c.count > 0),
    ],
    [videos, categories, labels.all],
  );
  const visible = active === 'all' ? videos : videos.filter((v) => v.categoryKey === active);
  const reels = visible.filter((v) => v.orientation !== 'horizontal');
  const films = visible.filter((v) => v.orientation === 'horizontal');

  const facade = (video: VideoView, orientation: 'portrait' | 'landscape', sizes: string) => (
    <VideoFacade
      video={video}
      orientation={orientation}
      playLabel={t(labels.play, { title: video.title })}
      fallbackHref={fallbackHref}
      fallbackLabel={t(labels.fallback, { title: video.title })}
      closeLabel={labels.close}
      sizes={sizes}
    />
  );

  return (
    <div>
      {pills.length > 2 ? <FilterPills pills={pills} active={active} onSelect={setActive} label={labels.filter} /> : null}

      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={active}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-live="polite"
        >
          {visible.length === 0 ? (
            <p className="mt-12 rounded-3xl border border-dashed border-silver p-10 text-center text-ink-500">{labels.empty}</p>
          ) : null}

          {reels.length > 0 ? (
            <ul className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 md:pb-16 lg:gap-x-8 lg:gap-y-12">
              {reels.map((video, i) => (
                <li key={video.id} className={i % 3 === 1 ? 'md:translate-y-16' : undefined}>
                  {facade(video, 'portrait', '(min-width: 768px) 30vw, 48vw')}
                </li>
              ))}
            </ul>
          ) : null}

          {films.length > 0 ? (
            <ul className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2 lg:gap-8">
              {films.map((video) => (
                <li key={video.id}>{facade(video, 'landscape', '(min-width: 768px) 50vw, 100vw')}</li>
              ))}
            </ul>
          ) : null}
        </m.div>
      </AnimatePresence>
    </div>
  );
}
