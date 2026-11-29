'use client';

import { useMemo } from 'react';
import type { Dictionary } from '@/dictionaries';
import { t } from '@/lib/format';
import { useCms } from '@/lib/cms/CmsProvider';
import { useContact, useGlobals } from '@/lib/cms/hooks';
import { useDepartments } from '@/lib/cms/live';
import { phoneHref, plain, safeMapEmbed, tx } from '@/lib/cms/text';
import type { DepartmentView } from '@/lib/cms/views';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { GlassCard } from '@/components/shared/glass/GlassCard';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { BookingForm } from './BookingForm';
import { ClinicLocations, type ClinicView } from './ClinicLocations';

interface ContactSectionProps {
  formCopy: Dictionary['contact']['form'];
  infoCopy: Dictionary['contact']['info'];
  intlLocale: string;
  /** Built-in departments (only ids + titles of procedures are needed for the dropdown). */
  departments: DepartmentView[];
  /** Built-in clinic branches. */
  clinics: ClinicView[];
}

function embedFor(query: string, lang: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=${lang}&z=15&output=embed`;
}

function directionsFor(embed: string | undefined, address: string): string {
  let query = address;
  try {
    query = (embed && new URL(embed).searchParams.get('q')) || address;
  } catch {
    /* keep the address */
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

/**
 * Booking form (→ WhatsApp) + clinic branches with the map.
 * Live from the CMS: services for the dropdown, clinics (site_globals.clinics), WhatsApp number,
 * phones and e-mail, and the two headings (page_sections "contact_form" / "contact_info").
 */
export function ContactSection({ formCopy, infoCopy, intlLocale, departments: builtInDepartments, clinics: builtInClinics }: ContactSectionProps) {
  const { lang } = useCms();
  const globals = useGlobals();
  const contact = useContact();
  const departments = useDepartments(builtInDepartments);

  const serviceGroups = useMemo(
    () =>
      departments.map((d) => ({
        label: d.title,
        options: [
          { value: `spec:${d.id}`, label: d.title },
          ...d.groups.flatMap((g) => g.procedures).map((p) => ({ value: `proc:${p.id}`, label: p.title })),
        ],
      })),
    [departments],
  );

  const clinics = useMemo<ClinicView[]>(() => {
    if (!globals || globals.clinics.length === 0) return builtInClinics;
    return globals.clinics.map((c, i) => {
      const name = tx(c, 'name', lang) ?? '';
      const address = tx(c, 'address', lang) ?? '';
      const embed = safeMapEmbed(plain(c, 'map_embed_url')) ?? embedFor(address || name, lang);
      const phone = plain(c, 'phone');
      return {
        id: `clinic-${i}`,
        name,
        address,
        hours: tx(c, 'working_hours', lang) ?? '',
        phoneDisplay: phone ?? contact.phoneDisplay,
        phoneHref: phone ? phoneHref(phone) : contact.phoneHref,
        mapSrc: embed,
        mapTitle: t(infoCopy.mapTitle, { name }),
        directionsHref: plain(c, 'directions_url') ?? directionsFor(embed, address || name),
      };
    });
  }, [globals, builtInClinics, lang, contact.phoneDisplay, contact.phoneHref, infoCopy.mapTitle]);

  return (
    <section id="booking" className="section-y bg-paper">
      <GlassStage tone="light" layout="a" />
      <div className="container-x grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12">
        {/* Booking form on a slab of liquid glass (3D tilt; holds still while a field is focused).
            First in DOM = right side in RTL. */}
        <div className="min-w-0 lg:col-span-7">
          <GlassCard tone="light" maxTilt={4} freezeOnFocus contentClassName="p-5 sm:p-9 lg:p-10">
            <div className="[transform:translateZ(36px)]">
              <SectionHeading align="start" cms="contact_form" title={formCopy.title} description={formCopy.description} className="max-w-none" />
            </div>
            <div className="mt-9 [transform-style:preserve-3d]">
              <BookingForm
                key={`${serviceGroups.length}-${clinics.length}`}
                labels={formCopy}
                intlLocale={intlLocale}
                whatsappNumber={contact.whatsappNumber}
                serviceGroups={serviceGroups}
                generalOption={{ value: 'general', label: formCopy.generalConsultation }}
                branches={clinics.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
          </GlassCard>
        </div>

        <Reveal className="min-w-0 lg:col-span-5 lg:ps-4" delay={0.1}>
          <SectionHeading align="start" cms="contact_info" title={infoCopy.title} description={infoCopy.description} className="mb-8" />
          <ClinicLocations
            key={clinics.map((c) => c.name).join('|')}
            clinics={clinics}
            email={contact.email}
            labels={{
              branches: infoCopy.branches,
              hours: infoCopy.hours,
              phone: infoCopy.phone,
              email: infoCopy.email,
              address: infoCopy.address,
              directions: infoCopy.directions,
            }}
          />
        </Reveal>
      </div>
    </section>
  );
}
