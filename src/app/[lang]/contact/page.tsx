import type { Metadata } from 'next';
import { CalendarCheck } from 'lucide-react';
import { resolveLocale, type LangParams } from '@/i18n/server';
import { localeMeta } from '@/i18n/config';
import { getDictionary, t } from '@/dictionaries';
import { heroImages } from '@/data/media';
import { clinics, directionsUrl, mapEmbedUrl } from '@/data/clinics';
import { departments } from '@/data/services';
import { buildPageMetadata } from '@/lib/seo';
import { buildBreadcrumbs } from '@/lib/breadcrumbs';
import { departmentView } from '@/lib/cms/views';
import { routes } from '@/lib/routes';
import { telUrl } from '@/lib/utils';
import { WHATSAPP_HREF_PREFIX } from '@/lib/cms/text';
import { UnifiedHero } from '@/components/shared/UnifiedHero';
import { JsonLd } from '@/components/shared/JsonLd';
import { WhatsAppIcon } from '@/components/shared/BrandIcons';
import { ContactSection } from '@/components/sections/contact/ContactSection';
import type { ClinicView } from '@/components/sections/contact/ClinicLocations';
import { PageCtaBanner } from '@/components/sections/shared/PageCtaBanner';

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await resolveLocale(params);
  const { meta } = getDictionary(lang);
  return buildPageMetadata({
    lang,
    path: routes.contact,
    title: meta.pages.contact.title,
    description: meta.pages.contact.description,
  });
}

export default async function ContactPage({ params }: LangParams) {
  const lang = await resolveLocale(params);
  const dict = getDictionary(lang);
  const hero = dict.hero.contact;
  const info = dict.contact.info;
  const crumbs = buildBreadcrumbs(lang, dict, [{ label: dict.nav.contact, path: routes.contact }]);

  // Built-in content for the first paint — the CMS (services, clinics, numbers) replaces it live
  const departmentOptions = departments.map((d) => {
    const view = departmentView(d, lang);
    return {
      ...view,
      description: '',
      highlights: [],
      groups: view.groups.map((g) => ({
        ...g,
        procedures: g.procedures.map((p) => ({ ...p, description: '', stay: '', recovery: '', image: '' })),
      })),
    };
  });
  const clinicViews: ClinicView[] = clinics.map((c) => ({
    id: c.id,
    name: c.name[lang],
    address: c.address[lang],
    hours: c.hours[lang],
    phoneDisplay: c.phone.display,
    phoneHref: telUrl(c.phone.e164),
    mapSrc: mapEmbedUrl(c.mapQuery, lang),
    mapTitle: t(info.mapTitle, { name: c.name[lang] }),
    directionsHref: directionsUrl(c.mapQuery),
  }));

  return (
    <>
      <UnifiedHero
        lang={lang}
        cms="hero_contact"
        image={heroImages.contact}
        title={hero.title}
        accent={hero.accent}
        subtitle={hero.subtitle}
        breadcrumbs={crumbs.items}
        breadcrumbLabel={dict.common.breadcrumb}
        ctas={[
          {
            label: dict.common.bookNow,
            href: '#booking',
            icon: <CalendarCheck aria-hidden="true" className="size-5" />,
          },
          {
            label: dict.common.whatsapp,
            // Resolved in the browser to the clinic's (CMS) WhatsApp number + default message
            href: `${WHATSAPP_HREF_PREFIX}${encodeURIComponent(dict.floating.whatsappGreeting)}`,
            external: true,
            variant: 'whatsapp',
            icon: <WhatsAppIcon className="size-5" />,
          },
        ]}
      />

      <ContactSection
        formCopy={dict.contact.form}
        infoCopy={info}
        intlLocale={localeMeta[lang].intl}
        departments={departmentOptions}
        clinics={clinicViews}
      />

      <PageCtaBanner lang={lang} dict={dict} copy={dict.contact.cta} page="contact" contactHref="#booking" />
      <JsonLd data={crumbs.schema} />
    </>
  );
}
