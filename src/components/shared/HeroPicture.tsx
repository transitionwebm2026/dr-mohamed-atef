'use client';

import { useSection } from '@/lib/cms/hooks';
import { plain } from '@/lib/cms/text';

interface HeroPictureProps {
  /** page_sections key whose image_url (+ extra_json.mobile_image_url) replaces the built-in photo. */
  cms?: string;
  desktop: string;
  mobile: string;
  alt: string;
}

/** Full-bleed hero photo (LCP element). Built-in art direction until the CMS provides its own. */
export function HeroPicture({ cms, desktop, mobile, alt }: HeroPictureProps) {
  const section = useSection(cms ?? '');
  const liveDesktop = plain(section, 'image_url');
  const liveMobile = plain(section?.extra_json, 'mobile_image_url');
  const desktopSrc = liveDesktop ?? desktop;
  const mobileSrc = liveMobile ?? liveDesktop ?? mobile;
  const builtIn = !liveDesktop && !liveMobile;

  return (
    <picture key={`${desktopSrc}|${mobileSrc}`}>
      <source
        media="(max-width: 767px)"
        srcSet={mobileSrc}
        type={builtIn ? 'image/webp' : undefined}
        width={828}
        height={1300}
      />
      <img
        src={desktopSrc}
        alt={alt}
        width={2560}
        height={1080}
        fetchPriority="high"
        loading="eager"
        decoding="async"
        // lg+: nudge the (centred) subject ~5% away from the copy side so the face stays clear
        className="absolute inset-0 -z-20 size-full object-cover object-[50%_18%] md:object-[50%_22%] lg:ltr:object-[45%_22%] lg:rtl:object-[55%_22%]"
      />
    </picture>
  );
}
