import { navOrder, routes, type RouteKey } from '@/lib/routes';

/** Photo shown in the menu while a built-in page is hovered. The admin can override it per link. */
export const navPreviews: Record<RouteKey, string> = {
  home: '/images/doctor/portrait.webp',
  about: '/images/videos/intro.webp',
  services: '/images/services/colorectal-oncology.webp',
  reviews: '/images/articles/colon-cancer-early-signs.webp',
  videos: '/images/videos/short-2.webp',
  articles: '/images/articles/breast-cancer-surgery-guide.webp',
  contact: '/images/videos/promo.webp',
};

/** Built-in photo for a locale-free href like "/about/" (undefined for custom / anchor links). */
export function builtInNavPreview(href: string | undefined): string | undefined {
  const key = navOrder.find((k) => routes[k] === href);
  return key ? navPreviews[key] : undefined;
}
