'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useContact } from '@/lib/cms/hooks';
import { useFaqViews } from '@/lib/cms/live';
import { LiveText } from '@/lib/cms/LiveText';
import type { FaqView } from '@/lib/cms/views';
import { Accordion } from '@/components/shared/Accordion';
import { ButtonLink, KnobArrow } from '@/components/shared/ButtonLink';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';

interface FaqSectionProps {
  faqs: FaqView[];
  /** Which FAQs to show once the CMS is live: "عرض في الرئيسية" or "عرض في صفحة الخدمات". */
  scope: 'home' | 'services';
  /** page_sections key of the heading ("home_faq" / "services_faq"). */
  cms: string;
  title: string;
  description: string;
  id?: string;
  more?: { label: string; href: string };
  ask: { label: string; message: string };
  className?: string;
}

export function FaqSection({ faqs: builtIn, scope, cms, title, description, id, more, ask, className }: FaqSectionProps) {
  const items = useFaqViews(builtIn, scope);
  const contact = useContact();
  if (items.length === 0) return null;

  return (
    <section id={id} className={className ?? 'section-y bg-white'}>
      <div className="container-x grid gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:sticky lg:top-32 lg:col-span-5 lg:self-start">
          <SectionHeading align="start" cms={cms} title={title} description={description} />
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href={contact.whatsappUrl(ask.message)} external variant="dark" icon={<MessageCircle />}>
              {ask.label}
            </ButtonLink>
            {more ? (
              <Link
                href={more.href}
                className="group/btn link-sweep inline-flex items-center gap-2 pb-1 text-sm font-bold text-ink"
              >
                <LiveText s={cms} f="cta_primary">
                  {more.label}
                </LiveText>
                <KnobArrow />
              </Link>
            ) : null}
          </div>
        </Reveal>
        <Reveal className="lg:col-span-7" delay={0.1}>
          <Accordion key={items.map((f) => f.id).join()} items={items} />
        </Reveal>
      </div>
    </section>
  );
}
