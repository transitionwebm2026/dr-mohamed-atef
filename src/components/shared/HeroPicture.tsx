'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { useSection } from '@/lib/cms/hooks';
import { plain } from '@/lib/cms/text';

interface HeroPictureProps {
  /** page_sections key whose image_url (+ extra_json.mobile_image_url) replaces the built-in photo. */
  cms?: string;
  desktop: string;
  mobile: string;
  alt: string;
}

const pictureClass =
  'absolute inset-0 -z-20 size-full object-cover object-[50%_18%] md:object-[50%_22%] lg:ltr:object-[45%_22%] lg:rtl:object-[55%_22%]';

/**
 * Full-bleed hero photo (LCP element). Shows the built-in art direction instantly, then — once
 * the CMS hydrates with its own photo — downloads it fully in the background and only brings it
 * in with a soft crossfade once it is ready, so visitors never see a half-loaded image pop in.
 */
export function HeroPicture({ cms, desktop, mobile, alt }: HeroPictureProps) {
  const section = useSection(cms ?? '');
  const liveDesktop = plain(section, 'image_url');
  const liveMobile = plain(section?.extra_json, 'mobile_image_url');
  const targetDesktop = liveDesktop ?? desktop;
  const targetMobile = liveMobile ?? liveDesktop ?? mobile;

  // Start from whatever is already known on this very first render (the CMS snapshot baked into
  // the static HTML, when it has this photo) — only a photo that arrives *later*, from the live
  // Supabase fetch, needs the preload-then-crossfade treatment below.
  const [shown, setShown] = useState({ desktop: targetDesktop, mobile: targetMobile });
  const builtIn = shown.desktop === desktop && shown.mobile === mobile;

  useEffect(() => {
    if (targetDesktop === shown.desktop && targetMobile === shown.mobile) return;
    let cancelled = false;
    const preload = new Image();
    preload.src = targetDesktop;
    const commit = () => {
      if (!cancelled) setShown({ desktop: targetDesktop, mobile: targetMobile });
    };
    // Already cached (or failed) → swap immediately; otherwise wait for the full download.
    if (preload.complete) commit();
    else {
      preload.onload = commit;
      preload.onerror = commit;
    }
    return () => {
      cancelled = true;
    };
  }, [targetDesktop, targetMobile, shown.desktop, shown.mobile]);

  return (
    <AnimatePresence initial={false}>
      <m.picture
        key={`${shown.desktop}|${shown.mobile}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <source
          media="(max-width: 767px)"
          srcSet={shown.mobile}
          type={builtIn ? 'image/webp' : undefined}
          width={828}
          height={1300}
        />
        <img
          src={shown.desktop}
          alt={alt}
          width={2560}
          height={1080}
          fetchPriority="high"
          loading="eager"
          decoding="async"
          // lg+: nudge the (centred) subject ~5% away from the copy side so the face stays clear
          className={pictureClass}
        />
      </m.picture>
    </AnimatePresence>
  );
}
