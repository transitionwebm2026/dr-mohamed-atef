import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';
import { defaultLocale, localeMeta, otherLocale } from '@/i18n/config';
import { getDictionary } from '@/dictionaries';
import { ogImage } from '@/data/media';
import { languageAlternates, localizedPath } from '@/lib/routes';

const target = localizedPath(defaultLocale, '/');
const dict = getDictionary(defaultLocale);
const title = 'د. محمد عاطف | Dr. Mohamed Atef';
const images = [{ url: ogImage.src, width: ogImage.width, height: ogImage.height, alt: dict.meta.siteTitle }];

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title,
  description: dict.meta.siteDescription,
  robots: { index: false, follow: true },
  alternates: { canonical: target, languages: languageAlternates('/') },
  openGraph: {
    type: 'website',
    url: target,
    title,
    description: dict.meta.siteDescription,
    siteName: dict.meta.siteName,
    locale: localeMeta[defaultLocale].ogLocale,
    alternateLocale: [localeMeta[otherLocale(defaultLocale)].ogLocale],
    images,
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description: dict.meta.siteDescription,
    images: images.map((i) => i.url),
  },
};

/**
 * Static hosts can't run middleware, so "/" redirects client-side (meta refresh + JS).
 * public/.htaccess also performs a server-side 301 on Apache/LiteSpeed (Hostinger).
 */
export default function RootRedirectPage() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <script
        dangerouslySetInnerHTML={{
          __html: `location.replace(${JSON.stringify(target)} + location.search + location.hash);`,
        }}
      />
      <p style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem 1rem', textAlign: 'center' }}>
        <a href={localizedPath('ar', '/')}>العربية</a> · <a href={localizedPath('en', '/')}>English</a>
      </p>
    </>
  );
}
