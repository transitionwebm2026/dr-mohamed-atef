'use client';

import Link from 'next/link';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { SocialNetwork } from '@/config/site';
import { useContact, useGlobals, useNav } from '@/lib/cms/hooks';
import { isExternalHref, plain, resolveHref, tx } from '@/lib/cms/text';
import type { NavRow } from '@/lib/supabase/types';
import { localizedPath, routes } from '@/lib/routes';
import { LogoFull } from './Logo';
import { CreditBadge } from './CreditBadge';
import { SocialLinks } from './SocialLinks';
import { WhatsAppIcon } from './BrandIcons';

export interface FooterCopy {
  siteName: string;
  logoTagline: string;
  tagline: string;
  quickLinks: string;
  specialties: string;
  contact: string;
  rights: string;
  disclaimer: string;
  credit: string;
  whatsapp: string;
  callUs: string;
  whatsappGreeting: string;
  social: Record<SocialNetwork, string>;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterClinic {
  id: string;
  name: string;
  address: string;
  hours: string;
}

interface FooterProps {
  lang: Locale;
  year: number;
  copy: FooterCopy;
  /** Built-in links, replaced by the CMS menus (site_navigation) when they exist. */
  quickLinks: FooterLink[];
  serviceLinks: FooterLink[];
  clinics: FooterClinic[];
}

function linksFrom(rows: NavRow[] | undefined, lang: Locale, fallback: FooterLink[]): (FooterLink & { external: boolean })[] {
  if (!rows) return fallback.map((l) => ({ ...l, external: false }));
  return rows.map((r) => {
    const href = resolveHref(r.href, lang);
    return { label: tx(r, 'label', lang) ?? r.href, href, external: isExternalHref(href) };
  });
}

export function Footer({ lang, year, copy, quickLinks, serviceLinks, clinics }: FooterProps) {
  const globals = useGlobals();
  const contact = useContact();
  const quick = linksFrom(useNav('footer_quick'), lang, quickLinks);
  const services = linksFrom(useNav('footer_services'), lang, serviceLinks);

  const siteName = tx(globals, 'site_name', lang) ?? copy.siteName;
  const branches: FooterClinic[] =
    globals && globals.clinics.length > 0
      ? globals.clinics.map((c, i) => ({
          id: `clinic-${i}`,
          name: tx(c, 'name', lang) ?? '',
          address: tx(c, 'address', lang) ?? '',
          hours: tx(c, 'working_hours', lang) ?? '',
        }))
      : clinics;

  const headingClass = 'mb-5 flex items-center gap-2 font-display text-base font-semibold text-white';
  const headingDot = <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />;
  const linkClass = 'link-sweep pb-0.5 text-white/70 transition-colors hover:text-white';
  const contactClass = 'flex items-center gap-3 text-white/80 transition-colors hover:text-gold';

  const renderLinks = (links: ReturnType<typeof linksFrom>) =>
    links.map((link) => (
      <li key={`${link.href}-${link.label}`}>
        {link.external ? (
          <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {link.label}
          </a>
        ) : (
          <Link href={link.href} className={linkClass}>
            {link.label}
          </Link>
        )}
      </li>
    ));

  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      {/* Oversized hairline ring (logo motif) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        fill="none"
        className="pointer-events-none absolute -top-72 size-[40rem] text-white/[0.06] ltr:-left-60 rtl:-right-60"
      >
        <circle cx="300" cy="300" r="296" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <circle cx="300" cy="300" r="230" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="container-x relative grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-4">
          <Link href={localizedPath(lang, routes.home)} className="inline-block rounded-xl">
            <LogoFull
              src={plain(globals, 'logo_dark_url')}
              alt={`${siteName} — ${tx(globals, 'site_tagline', lang) ?? copy.logoTagline}`}
              className="w-40"
            />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">{tx(globals, 'footer_bio', lang) ?? copy.tagline}</p>
          <SocialLinks labels={copy.social} className="mt-5" />
        </div>

        {quick.length > 0 ? (
          <nav aria-label={copy.quickLinks} className="lg:col-span-2">
            <h2 className={headingClass}>
              {headingDot}
              {copy.quickLinks}
            </h2>
            <ul className="grid gap-2.5 text-sm">{renderLinks(quick)}</ul>
          </nav>
        ) : null}

        {services.length > 0 ? (
          <nav aria-label={copy.specialties} className="lg:col-span-3">
            <h2 className={headingClass}>
              {headingDot}
              {copy.specialties}
            </h2>
            <ul className="grid gap-2.5 text-sm">{renderLinks(services)}</ul>
          </nav>
        ) : null}

        <div className="lg:col-span-3">
          <h2 className={headingClass}>
            {headingDot}
            {copy.contact}
          </h2>
          <ul className="grid gap-3 text-sm">
            <li>
              <a href={contact.phoneHref} aria-label={`${copy.callUs}: ${contact.phoneDisplay}`} className={contactClass}>
                <Phone aria-hidden="true" className="size-4 shrink-0 text-gold" />
                <span dir="ltr" className="whitespace-nowrap">{contact.phoneDisplay}</span>
              </a>
            </li>
            {contact.secondaryPhone ? (
              <li>
                <a href={contact.secondaryPhone.href} aria-label={`${copy.callUs}: ${contact.secondaryPhone.display}`} className={contactClass}>
                  <Phone aria-hidden="true" className="size-4 shrink-0 text-gold" />
                  <span dir="ltr" className="whitespace-nowrap">{contact.secondaryPhone.display}</span>
                </a>
              </li>
            ) : null}
            <li>
              <a href={contact.whatsappUrl(contact.greeting(copy.whatsappGreeting))} target="_blank" rel="noopener noreferrer" className={contactClass}>
                <WhatsAppIcon className="size-4 shrink-0 text-gold" />
                {copy.whatsapp}
              </a>
            </li>
            {contact.email ? (
              <li>
                <a href={`mailto:${contact.email}`} className={contactClass}>
                  <Mail aria-hidden="true" className="size-4 shrink-0 text-gold" />
                  <span dir="ltr">{contact.email}</span>
                </a>
              </li>
            ) : null}
            {branches.map((c) => (
              <li key={c.id} className="flex gap-3 text-white/70">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
                <span>
                  <span className="block font-bold text-white/90">{c.name}</span>
                  {c.address}
                  {c.hours ? (
                    <span className="mt-1 flex items-center gap-1.5 text-xs text-white/55">
                      <Clock aria-hidden="true" className="size-3.5" />
                      {c.hours}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Credit badge — centred above the divider line */}
      <div className="container-x relative flex justify-center pb-7">
        <CreditBadge label={copy.credit} />
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-4 text-xs text-white/55 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {siteName}. {tx(globals, 'copyright', lang) ?? copy.rights}.
          </p>
          <p className="max-w-xl">{tx(globals, 'footer_disclaimer', lang) ?? copy.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
