'use client';

import { CalendarCheck } from 'lucide-react';
import type { Dictionary } from '@/dictionaries';
import { useDepartments } from '@/lib/cms/live';
import type { DepartmentView } from '@/lib/cms/views';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/shared/ButtonLink';
import { DataIcon } from '@/components/shared/DataIcon';
import { GoldCheck } from '@/components/shared/GoldCheck';
import { headingClass } from '@/components/shared/SectionHeading';
import { GlassStage } from '@/components/shared/glass/GlassStage';
import { ProcedureShowcase } from './ProcedureShowcase';

const stageLayouts = ['c', 'a', 'b'] as const;

interface SpecialtyDetailsProps {
  copy: Dictionary['services']['detail'];
  contactHref: string;
  dir: 'rtl' | 'ltr';
  departments: DepartmentView[];
}

/**
 * One rich section per department, each addressable by its id (#surgical-oncology …).
 * CMS: the services tree (department → sub-specialty → procedure).
 */
export function SpecialtyDetails({ copy, contactHref, dir, departments: builtIn }: SpecialtyDetailsProps) {
  const departments = useDepartments(builtIn);

  return (
    <div>
      {departments.map((d, index) => {
        const groups = d.groups.filter((g) => g.procedures.length > 0);

        // Split header: title + description on the start side, highlights + CTA on the end side
        const intro = (
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <h2 id={`${d.id}-title`} className={headingClass}>
                {d.title}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-loose text-ink-500 sm:text-lg">{d.description}</p>
            </div>
            <div className="lg:col-span-5 lg:pt-3">
              {d.highlights.length > 0 ? (
                <ul className="grid gap-3.5">
                  {d.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-3 font-bold text-ink">
                      <GoldCheck className="mt-0.5" />
                      {h}
                    </li>
                  ))}
                </ul>
              ) : null}
              <ButtonLink
                href={`${contactHref}?service=${encodeURIComponent(`spec:${d.id}`)}#booking`}
                className="mt-8"
                variant="dark"
                icon={<CalendarCheck />}
              >
                {copy.book}
              </ButtonLink>
            </div>
          </div>
        );

        return (
          <section
            key={d.id}
            id={d.id}
            aria-labelledby={`${d.id}-title`}
            className={cn('section-y', index % 2 === 0 ? 'bg-paper' : 'bg-white')}
          >
            {/* Lit backdrop for the glass (static here — several sections in a row) */}
            <GlassStage tone="light" layout={stageLayouts[index % stageLayouts.length]} animated={false} />
            <div className="container-x">
              {groups.length > 0 ? (
                <ProcedureShowcase
                  key={groups.map((g) => g.id).join()}
                  groups={groups}
                  intro={intro}
                  badge={<DataIcon name={d.icon} className="size-6" />}
                  reversed={index % 2 === 1}
                  dir={dir}
                  labels={{
                    title: copy.proceduresTitle,
                    hint: copy.proceduresHint,
                    groups: copy.groups,
                  }}
                />
              ) : (
                intro
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
