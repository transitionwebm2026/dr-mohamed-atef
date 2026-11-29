'use client';

import { useMemo } from 'react';
import { siteConfig, type SocialNetwork } from '@/config/site';
import { telUrl } from '@/lib/utils';
import type { GlobalsRow, NavLocation, NavRow, SectionRow } from '@/lib/supabase/types';
import type { LiveCms } from './bundle';
import { useCms } from './CmsProvider';
import { phoneHref, plain, tx } from './text';

export { useCms };

/** One page_sections row (undefined until loaded / when not in the CMS). */
export function useSection(key: string): SectionRow | undefined {
  return useCms().data?.sections[key];
}

export function useGlobals(): GlobalsRow | null {
  return useCms().data?.globals ?? null;
}

/** Visible links of a menu, or undefined when that menu has no rows (→ use the built-in links). */
export function useNav(location: NavLocation): NavRow[] | undefined {
  const rows = useCms().data?.nav[location];
  return useMemo(() => rows?.filter((r) => r.is_visible), [rows]);
}

type Collection = 'services' | 'videos' | 'articles' | 'reviews' | 'faqs';

/** Live rows of a collection, or undefined when the table is empty (→ use the built-in content). */
export function useLiveRows<K extends Collection>(collection: K): LiveCms[K] | undefined {
  const rows = useCms().data?.[collection];
  return rows && rows.length > 0 ? rows : undefined;
}

export interface ContactInfo {
  phoneDisplay: string;
  phoneHref: string;
  secondaryPhone: { display: string; href: string } | null;
  whatsappNumber: string;
  /** wa.me link with an optional pre-filled message. */
  whatsappUrl: (message?: string) => string;
  /** The CMS default WhatsApp message, or the given built-in one. */
  greeting: (fallback: string) => string;
  email: string;
  socials: { network: SocialNetwork; url: string }[];
}

const SOCIAL_ORDER: SocialNetwork[] = ['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin'];

/** Phones, WhatsApp, e-mail and social links — live from site_globals, else src/config/site.ts. */
export function useContact(): ContactInfo {
  const { data, lang } = useCms();
  const g = data?.globals ?? null;

  return useMemo(() => {
    const phone = plain(g, 'primary_phone');
    const phone2 = plain(g, 'secondary_phone');
    const whatsappNumber = plain(g, 'whatsapp_number')?.replace(/\D/g, '') || siteConfig.whatsapp;
    // With a globals row, an empty social URL means "hidden"; without one, use the config
    const social: Record<SocialNetwork, string> = g
      ? { facebook: g.facebook_url, instagram: g.instagram_url, youtube: g.youtube_url, tiktok: g.tiktok_url, linkedin: g.linkedin_url }
      : siteConfig.social;

    return {
      phoneDisplay: phone ?? siteConfig.phone.display,
      phoneHref: phone ? phoneHref(phone) : telUrl(),
      secondaryPhone: phone2 ? { display: phone2, href: phoneHref(phone2) } : null,
      whatsappNumber,
      whatsappUrl: (message?: string) =>
        `https://wa.me/${whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ''}`,
      greeting: (fallback: string) => tx(g, 'whatsapp_default_msg', lang) ?? fallback,
      email: g ? (plain(g, 'email') ?? '') : siteConfig.email,
      socials: SOCIAL_ORDER.filter((n) => (social[n] ?? '').trim()).map((network) => ({ network, url: social[network]!.trim() })),
    };
  }, [g, lang]);
}
