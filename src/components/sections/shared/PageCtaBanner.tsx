import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/dictionaries';
import { localizedPath, routes } from '@/lib/routes';
import { CtaBanner } from '@/components/shared/CtaBanner';

export type CtaPage = 'home' | 'about' | 'services' | 'reviews' | 'videos' | 'articles' | 'contact';

interface PageCtaBannerProps {
  lang: Locale;
  dict: Dictionary;
  copy: { title: string; subtitle: string };
  /** Which page's closing banner this is — its copy is editable in the CMS as `cta_<page>`. */
  page: CtaPage;
  /** Override the booking target (e.g. '#booking' on the contact page itself). */
  contactHref?: string;
}

export function PageCtaBanner({ lang, dict, copy, page, contactHref }: PageCtaBannerProps) {
  return (
    <CtaBanner
      cms={`cta_${page}`}
      title={copy.title}
      subtitle={copy.subtitle}
      bookLabel={dict.common.bookConsultation}
      bookHref={contactHref ?? `${localizedPath(lang, routes.contact)}#booking`}
      callLabel={dict.common.callUs}
      whatsappLabel={dict.common.whatsapp}
      whatsappMessage={dict.floating.whatsappGreeting}
    />
  );
}
