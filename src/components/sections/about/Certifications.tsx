import { localeMeta, type Locale } from '@/i18n/config';
import type { Dictionary } from '@/dictionaries';
import { certifications } from '@/data/doctor';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { CertCarousel } from './CertCarousel';

/** Degrees & memberships on a turning 3D cylinder of liquid glass; scanned certificates open full size. */
export function Certifications({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const copy = dict.about.certifications;

  return (
    <section className="section-y bg-ink text-white">
      <GlassStage tone="dark" layout="a" />
      <div className="container-x">
        <Reveal>
          <SectionHeading align="split" tone="dark" cms="about_certifications" title={copy.title} description={copy.description} />
        </Reveal>
        <div className="mt-12 lg:mt-16">
          <CertCarousel
            cms="about_certifications"
            dir={localeMeta[lang].dir}
            labels={{ previous: copy.previous, next: copy.next, region: copy.region, view: copy.view, close: copy.close }}
            items={certifications.map((c) => ({
              id: c.id,
              title: c.title[lang],
              issuer: c.issuer[lang],
              badge: c.badge[lang],
              icon: c.icon,
              image: c.image ?? '',
            }))}
          />
        </div>
      </div>
    </section>
  );
}
