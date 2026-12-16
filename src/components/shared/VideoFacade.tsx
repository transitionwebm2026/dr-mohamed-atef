'use client';

import { useEffect, useState } from 'react';
import { createPortal, preconnect } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { Play, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FacadeVideo {
  id: string;
  youtubeId?: string;
  /** Uploaded video file (MP4/WebM) — played inline with the native player. */
  videoUrl?: string;
  thumbnail: string;
  duration: string;
  title: string;
  topic: string;
}

interface VideoFacadeProps {
  video: FacadeVideo;
  orientation: 'landscape' | 'portrait' | 'cinema';
  /** Accessible label for the play button, e.g. "Play video: …". */
  playLabel: string;
  /** Used when the video has no YouTube ID yet (e.g. the channel URL). */
  fallbackHref: string;
  fallbackLabel: string;
  /** Accessible label for the popup's close button. */
  closeLabel: string;
  className?: string;
  /** Show the title/topic overlay on the thumbnail. */
  showMeta?: boolean;
  sizes?: string;
  /** Start playing right away (e.g. arriving from a link that targets this video). */
  autoPlay?: boolean;
}

const aspectClass = {
  landscape: 'aspect-video',
  portrait: 'aspect-[9/16]',
  cinema: 'aspect-video md:aspect-[21/9]',
} as const;

/** Modal player panel size — portrait reels get a tall, narrow panel instead of a wide one. */
const modalPanelClass = {
  landscape: 'aspect-video w-full max-w-4xl rounded-2xl',
  cinema: 'aspect-video w-full max-w-6xl rounded-2xl',
  portrait: 'aspect-[9/16] h-[min(85vh,160vw)] max-h-[85vh] w-auto max-w-[92vw] rounded-[1.75rem]',
} as const;

/**
 * Lightweight video facade: renders a static thumbnail + play button; clicking it opens the
 * YouTube iframe (or the uploaded MP4) in a lightbox popup over the page, so video grids add
 * zero video bytes / third-party JS to the initial page load (protects LCP / TBT).
 */
export function VideoFacade({
  video,
  orientation,
  playLabel,
  fallbackHref,
  fallbackLabel,
  closeLabel,
  className,
  showMeta = true,
  sizes,
  autoPlay = false,
}: VideoFacadeProps) {
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false);
  const hasFile = Boolean(video.videoUrl);
  const hasVideo = hasFile || Boolean(video.youtubeId);
  const portrait = orientation === 'portrait';

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (autoPlay && hasVideo) setActive(true);
  }, [autoPlay, hasVideo]);

  // While the popup is open: lock page scroll and let Escape close it.
  useEffect(() => {
    if (!active) return;
    const { style } = document.body;
    const previousOverflow = style.overflow;
    style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [active]);

  const warmConnections = () => {
    if (hasFile) return;
    preconnect('https://www.youtube-nocookie.com');
    preconnect('https://i.ytimg.com');
  };

  const frame = cn(
    'group relative isolate block w-full overflow-hidden bg-ink',
    aspectClass[orientation],
    orientation === 'portrait' ? 'arch' : orientation === 'landscape' ? 'rounded-[1.75rem]' : '',
    className,
  );

  const player = hasFile ? (
    <video
      src={video.videoUrl}
      poster={video.thumbnail}
      title={video.title}
      controls
      autoPlay
      playsInline
      preload="metadata"
      className="absolute inset-0 size-full bg-ink object-contain"
    />
  ) : (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
      title={video.title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      className="absolute inset-0 size-full border-0"
    />
  );

  const modal =
    mounted && hasVideo
      ? createPortal(
          <AnimatePresence>
            {active ? (
              <m.div
                role="dialog"
                aria-modal="true"
                aria-label={video.title}
                className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <button
                  type="button"
                  aria-label={closeLabel}
                  onClick={() => setActive(false)}
                  className="absolute inset-0 bg-ink/90 backdrop-blur-md"
                />
                <m.div
                  className={cn('relative overflow-hidden bg-ink shadow-2xl', modalPanelClass[orientation])}
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  {player}
                  <button
                    type="button"
                    onClick={() => setActive(false)}
                    aria-label={closeLabel}
                    className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-ink/70 text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors duration-200 hover:bg-gold hover:text-ink sm:size-10"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </button>
                </m.div>
              </m.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  // Portrait reels: the caption plate sits over the bottom fifth, where reel covers usually put
  // their headline. Shrink the cover from its top edge so that text rises clear of the plate
  // (the logo near the top barely moves, so the arch's curve doesn't clip it); a blurred copy of
  // the same cover fills the margin around it.
  const lifted = portrait && showMeta;

  const inner = (
    <>
      {lifted ? (
        <img
          src={video.thumbnail}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          sizes={sizes}
          className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-60 blur-2xl"
        />
      ) : null}
      <span className={cn('absolute inset-0 -z-10 overflow-hidden', lifted && 'arch origin-top scale-[0.86]')}>
        <img
          src={video.thumbnail}
          alt=""
          loading="lazy"
          decoding="async"
          sizes={sizes}
          width={portrait ? 540 : 1280}
          height={portrait ? 960 : 720}
          className="absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-105"
        />
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10',
          portrait
            ? 'bg-linear-to-t from-ink/95 via-ink/20 to-ink/10'
            : 'bg-linear-to-t from-ink/80 via-ink/25 to-ink/10',
        )}
      />
      {/* Play control: a glass disc inside the logo's ring — fills gold on hover */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition duration-500 group-hover:bg-gold group-hover:text-ink',
          portrait ? 'size-16' : 'size-18 sm:size-22',
        )}
      >
        <svg viewBox="0 0 48 48" fill="none" className="absolute inset-0 size-full -rotate-90 transition-transform duration-700 group-hover:rotate-90">
          <circle cx="24" cy="24" r="22.5" strokeWidth="1.25" vectorEffect="non-scaling-stroke" className="stroke-white/50" />
          <circle
            cx="24"
            cy="24"
            r="22.5"
            pathLength={100}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="22 100"
            className="stroke-gold"
          />
        </svg>
        <Play className={cn('relative translate-x-0.5 fill-current', portrait ? 'size-5' : 'size-6 sm:size-7')} />
      </span>

      {showMeta ? (
        // Caption on a plate of liquid glass floating over the thumbnail
        // Caption on a small plate of liquid glass — compact on phones so the picture stays the hero
        <span className={cn('absolute inset-x-0 bottom-0', portrait ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-4')}>
          <span className="relative block">
            <span aria-hidden="true" className="liquid-glass absolute inset-0 rounded-[1.1rem] sm:rounded-[1.4rem]" />
            <span className={cn('relative flex flex-col items-start gap-1.5 text-start sm:gap-2', portrait ? 'p-2.5 sm:p-4' : 'p-3 sm:p-5 lg:p-6')}>
              <span className="flex items-center gap-1.5 text-[0.6rem] font-bold sm:gap-2 sm:text-xs">
                <span className="rounded-full bg-gold px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">{video.topic}</span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-white sm:px-2.5 sm:py-1" translate="no">
                  {video.duration}
                </span>
              </span>
              <span
                className={cn(
                  'line-clamp-2 font-bold text-white',
                  portrait ? 'text-xs leading-snug sm:text-[0.95rem]' : 'text-sm sm:text-lg lg:text-xl',
                )}
              >
                {video.title}
              </span>
            </span>
          </span>
        </span>
      ) : null}
    </>
  );

  if (!hasVideo) {
    return (
      <a href={fallbackHref} target="_blank" rel="noopener noreferrer" aria-label={fallbackLabel} className={frame}>
        {inner}
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setActive(true)}
        onPointerEnter={warmConnections}
        onFocus={warmConnections}
        aria-label={playLabel}
        className={frame}
      >
        {inner}
      </button>
      {modal}
    </>
  );
}
