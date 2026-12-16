'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { AudioWaveform, Flame, Gauge, Microscope, MonitorPlay, Paperclip, Plus, Radar, Scissors, X, Zap, type LucideIcon } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/dictionaries';
import { useSection } from '@/lib/cms/hooks';
import { itemText, sectionItems, splitParagraphs } from '@/lib/cms/text';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHeading } from '@/components/shared/SectionHeading';

type DevicesCopy = Dictionary['services']['devices'];

interface DeviceView {
  title: string;
  text: string;
  details: string;
  image: string;
}

/** Shown in place of a photo until one is uploaded from the dashboard. */
const fallbackIcons: LucideIcon[] = [Zap, Microscope, MonitorPlay, Flame, Paperclip, AudioWaveform, Gauge, Radar, Scissors];

function DeviceVisual({ device, index, className }: { device: DeviceView; index: number; className?: string }) {
  const Icon = fallbackIcons[index % fallbackIcons.length] ?? Zap;
  return (
    <div className={`relative overflow-hidden bg-paper ${className ?? ''}`}>
      {device.image ? (
        <img
          src={device.image}
          alt=""
          width={640}
          height={480}
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <span className="grid size-full place-items-center bg-gold/10">
          <span className="grid size-16 place-items-center rounded-full bg-white text-gold-ink shadow-float ring-1 ring-gold/40 transition duration-500 group-hover:scale-110">
            <Icon aria-hidden="true" className="size-7" strokeWidth={1.6} />
          </span>
        </span>
      )}
    </div>
  );
}

/** Popup with the device's full description. Esc / backdrop / close button dismiss it. */
function DeviceDialog({ device, index, copy, onClose }: { device: DeviceView; index: number; copy: DevicesCopy; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const paragraphs = splitParagraphs(device.details || device.text);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      // The close button is the only control inside — keep focus from escaping behind the popup
      if (event.key === 'Tab') {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <m.div
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto p-4 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button type="button" tabIndex={-1} aria-label={copy.close} onClick={onClose} className="absolute inset-0 cursor-default bg-ink/70 backdrop-blur-sm" />
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label={device.title}
        className="relative w-full max-w-lg overflow-hidden rounded-[1.75rem] bg-white shadow-float"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="group">
          <DeviceVisual device={device} index={index} className="aspect-[16/10] w-full" />
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white text-ink shadow-float transition hover:bg-gold"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
        <div className="p-6 sm:p-8">
          <h3 className="font-sans text-xl leading-relaxed font-extrabold text-ink sm:text-2xl">{device.title}</h3>
          <span aria-hidden="true" className="mt-3 block h-1 w-12 rounded-full bg-gold" />
          <div className="mt-4 grid gap-3">
            {paragraphs.map((p, i) => (
              <p key={i} className="leading-loose text-ink-700">
                {p}
              </p>
            ))}
          </div>
        </div>
      </m.div>
    </m.div>,
    document.body,
  );
}

/**
 * Equipment the doctor uses: small tiles (photo, name, one line) that open a popup with the full text.
 * CMS: page_sections "services_devices" (items: image, title, text, details) — any number of tiles.
 */
export function DevicesShowcase({ lang, copy }: { lang: Locale; copy: DevicesCopy }) {
  const section = useSection('services_devices');
  const devices: DeviceView[] =
    sectionItems(section, lang)
      ?.map((item) => ({
        title: itemText(item, 'title'),
        text: itemText(item, 'text'),
        details: itemText(item, 'details'),
        image: itemText(item, 'image'),
      }))
      .filter((d) => d.title) ?? copy.items.map((d) => ({ ...d, image: '' }));

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const close = useCallback(() => setOpenIndex(null), []);
  const open = openIndex === null ? undefined : devices[openIndex];

  if (devices.length === 0) return null;

  return (
    <section aria-labelledby="devices-title" className="section-y bg-white">
      <div className="container-x">
        <Reveal>
          <SectionHeading id="devices-title" cms="services_devices" title={copy.title} description={copy.description} />
        </Reveal>

        <ul className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-12">
          {devices.map((device, i) => (
            <Reveal as="li" variant="zoom" key={`${i}-${device.title}`} delay={(i % 3) * 0.08}>
              <button
                type="button"
                onClick={() => setOpenIndex(i)}
                aria-haspopup="dialog"
                className="group relative flex h-full w-full flex-col text-start focus-visible:outline-offset-4"
              >
                <span className="relative block">
                  <DeviceVisual device={device} index={i} className="aspect-[4/3] w-full rounded-[1.5rem]" />
                  <span
                    aria-hidden="true"
                    className="absolute end-3 bottom-3 grid size-10 translate-y-2 place-items-center rounded-full bg-gold text-ink opacity-0 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
                  >
                    <Plus className="size-5" />
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-1 pt-4">
                  <span className="font-sans text-base leading-relaxed font-bold text-ink">{device.title}</span>
                  <span className="mt-1.5 line-clamp-2 text-sm leading-loose text-ink-500">{device.text}</span>
                  <span className="sr-only">{copy.more}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {open && openIndex !== null ? <DeviceDialog key={openIndex} device={open} index={openIndex} copy={copy} onClose={close} /> : null}
      </AnimatePresence>
    </section>
  );
}
