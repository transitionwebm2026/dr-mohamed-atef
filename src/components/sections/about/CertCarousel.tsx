'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useInView, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { IconKey } from '@/data/types';
import { useCms } from '@/lib/cms/CmsProvider';
import { useSection } from '@/lib/cms/hooks';
import { itemText, sectionItems } from '@/lib/cms/text';
import { asIconKey } from '@/lib/cms/views';
import { cn } from '@/lib/utils';
import { DataIcon } from '@/components/shared/DataIcon';

export interface CertView {
  id: string;
  title: string;
  issuer: string;
  badge: string;
  icon: IconKey;
  /** Scan of the certificate; empty → the card shows its icon instead. */
  image: string;
}

interface Labels {
  previous: string;
  next: string;
  region: string;
  view: string;
  close: string;
}

interface CertCarouselProps {
  items: CertView[];
  dir: 'rtl' | 'ltr';
  labels: Labels;
}

const AUTOPLAY_MS = 3400;
const GAP = 26;
/** Pointer travel (px) after which a press counts as a drag, not a click. */
const DRAG_SLOP = 6;
const pad = (n: number) => String(n).padStart(2, '0');
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Credentials on a slowly turning 3D cylinder of liquid glass. Each card is a framed "document":
 * the scanned certificate when there is one, otherwise the credential's emblem. The card facing the
 * viewer is gold-tinted and opens its certificate full size; a card at the side turns to the front
 * when clicked. Turn it with the arrows, the arrow keys, or by dragging; it turns by itself while in
 * view (paused on hover / focus / while a certificate is open, off with reduced motion).
 * Every credential stays in the DOM as a plain list item.
 */
export function CertCarousel({ items: builtIn, dir, labels, cms }: CertCarouselProps & { cms?: string }) {
  // CMS: page_sections "about_certifications" → items (image, title, issuer, badge, icon)
  const { lang } = useCms();
  const live = sectionItems(useSection(cms ?? ''), lang);
  const items: CertView[] = live
    ? live.map((item, i) => ({
        id: `cert-${i}`,
        title: itemText(item, 'title'),
        issuer: itemText(item, 'issuer'),
        badge: itemText(item, 'badge'),
        icon: asIconKey(item.icon, 'membership'),
        image: itemText(item, 'image'),
      }))
    : builtIn;
  if (items.length === 0) return null;
  // Re-mount when the set changes so the cylinder geometry is rebuilt for the new count
  return <Cylinder key={items.map((c) => c.title + c.image).join('|')} items={items} dir={dir} labels={labels} />;
}

function Cylinder({ items, dir, labels }: CertCarouselProps) {
  const n = items.length;
  const angle = 360 / n;
  const sign = dir === 'rtl' ? -1 : 1;

  const regionRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(regionRef, { margin: '-15% 0px -15% 0px' });
  const [step, setStep] = useState(0);
  const [radius, setRadius] = useState(320);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [viewing, setViewing] = useState<CertView | null>(null);

  const rot = useSpring(0, { stiffness: 55, damping: 16, mass: 0.9 });
  const drag = useMotionValue(0);
  const rotateY = useTransform(() => rot.get() + drag.get());
  const startX = useRef<number | null>(null);
  /** Set when the last press turned into a drag, so the click that follows it is ignored. */
  const dragged = useRef(false);

  const front = ((step % n) + n) % n;

  // Cylinder radius from the card width, so neighbours just touch
  useIsoLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const measure = () => setRadius(el.offsetWidth / 2 / Math.tan(Math.PI / n) + GAP);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [n]);

  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(rm.matches);
    update();
    rm.addEventListener('change', update);
    return () => rm.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    rot.set(-sign * step * angle);
  }, [step, sign, angle, rot]);

  const paused = hovered || focused || dragging || reduced || !inView || viewing !== null;
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setStep((s) => s + 1), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const next = useCallback(() => setStep((s) => s + 1), []);
  const prev = useCallback(() => setStep((s) => s - 1), []);
  const closeViewer = useCallback(() => setViewing(null), []);

  /** Bring card i to the front the short way round. */
  const turnTo = (i: number) => {
    const ahead = (i - front + n) % n;
    setStep((s) => (ahead <= n / 2 ? s + ahead : s - (n - ahead)));
  };

  const onCardClick = (item: CertView, i: number) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (i !== front) turnTo(i);
    else if (item.image) setViewing(item);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX;
    dragged.current = false;
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    drag.set((e.clientX - startX.current) * 0.22);
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    setDragging(false);
    dragged.current = Math.abs(dx) > DRAG_SLOP;
    // Hand the dragged angle to the spring so nothing jumps, then settle on the nearest card
    rot.jump(rot.get() + drag.get());
    drag.set(0);
    const turned = Math.round((dx * 0.22) / angle) || (Math.abs(dx) > 40 ? Math.sign(dx) : 0);
    if (turned !== 0) setStep((s) => s - sign * turned);
    else rot.set(-sign * step * angle);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === forward) {
      e.preventDefault();
      next();
    } else if (e.key === back) {
      e.preventDefault();
      prev();
    }
  };

  const ringBtn =
    'grid size-12 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 backdrop-blur-md transition duration-300 ring-inset hover:bg-gold hover:text-ink hover:ring-gold';

  return (
    <>
      <div
        ref={regionRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.region}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
        onKeyDown={onKeyDown}
      >
        <div
          className="relative h-[29rem] cursor-grab touch-pan-y select-none [perspective:1400px] active:cursor-grabbing sm:h-[31rem] lg:h-[33rem]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* Pedestal glow under the front card */}
          <span aria-hidden="true" className="absolute start-1/2 bottom-0 h-16 w-[26rem] -translate-x-1/2 rounded-[50%] bg-gold/35 blur-3xl rtl:translate-x-1/2" />

          <m.ul
            style={{ rotateY, z: -radius, transformStyle: 'preserve-3d' }}
            className="absolute inset-x-0 top-4 mx-auto h-[25rem] w-60 sm:h-[27rem] sm:w-64 lg:h-[29rem] lg:w-72"
          >
            {items.map((item, i) => {
              const delta = Math.min(Math.abs(i - front), n - Math.abs(i - front));
              const isFront = i === front;
              const opens = isFront && Boolean(item.image);
              return (
                <li
                  key={item.id}
                  className="absolute inset-0 [backface-visibility:hidden]"
                  style={{ transform: `rotateY(${sign * i * angle}deg) translateZ(${radius}px)` }}
                >
                  <div
                    ref={i === 0 ? cardRef : undefined}
                    className={cn(
                      'group relative flex size-full flex-col rounded-[2rem] p-3.5 text-white transition-[opacity,scale] duration-700 sm:p-4',
                      isFront ? 'scale-105 opacity-100' : delta === 1 ? 'opacity-75' : 'opacity-35',
                    )}
                  >
                    <span aria-hidden="true" className={cn('liquid-glass absolute inset-0 rounded-[2rem]', isFront && 'liquid-glass-gold')} />

                    {/* The document: a mat with the scan (or the emblem) set into it */}
                    <button
                      type="button"
                      tabIndex={isFront ? 0 : -1}
                      aria-hidden={isFront ? undefined : true}
                      aria-haspopup={opens ? 'dialog' : undefined}
                      aria-label={opens ? `${labels.view}: ${item.title}` : item.title}
                      onClick={() => onCardClick(item, i)}
                      className={cn(
                        'relative block min-h-0 flex-1 rounded-[1.5rem] bg-white/[0.07] p-2 text-start ring-1 ring-white/15 ring-inset',
                        opens ? 'cursor-zoom-in' : isFront ? 'cursor-default' : 'cursor-pointer',
                      )}
                    >
                      <span className="relative block size-full overflow-hidden rounded-[1.1rem] shadow-[0_22px_40px_-22px_rgb(0_0_0/0.85)]">
                        {item.image ? (
                          <>
                            <img
                              src={item.image}
                              alt=""
                              width={960}
                              height={1280}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="size-full bg-paper object-cover object-top transition duration-700 ease-out group-hover:scale-[1.04]"
                            />
                            {/* A soft fade at the foot so the paper reads as framed, not cut off */}
                            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-ink/45 to-transparent" />
                          </>
                        ) : (
                          <Emblem icon={item.icon} front={isFront} />
                        )}
                      </span>

                      {item.badge ? (
                        <span
                          className="absolute start-4 top-4 rounded-full bg-ink/75 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur-md ring-inset"
                          translate="no"
                        >
                          {item.badge}
                        </span>
                      ) : null}

                      {item.image ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute end-4 bottom-4 grid size-10 place-items-center rounded-full shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)] transition duration-500',
                            isFront ? 'bg-gold text-ink group-hover:scale-110' : 'bg-white/85 text-ink',
                          )}
                        >
                          <Maximize2 className="size-4" strokeWidth={2.25} />
                        </span>
                      ) : null}
                    </button>

                    <h3 className="relative mt-4 line-clamp-2 px-1.5 font-sans text-base leading-relaxed font-bold text-white sm:text-lg">{item.title}</h3>
                    <p className="relative mt-1 line-clamp-1 px-1.5 pb-1 text-sm leading-relaxed text-gold">{item.issuer}</p>
                  </div>
                </li>
              );
            })}
          </m.ul>
        </div>

        <div className="mt-8 flex items-center justify-center gap-5">
          <button type="button" onClick={prev} aria-label={labels.previous} className={ringBtn}>
            <ChevronRight aria-hidden="true" className="size-5 ltr:rotate-180" />
          </button>
          <p className="min-w-24 text-center font-display text-white" dir="ltr" aria-live={paused ? 'polite' : 'off'}>
            <span className="text-3xl font-semibold text-gold">{pad(front + 1)}</span>
            <span className="ms-1.5 text-sm text-white/50">/ {pad(n)}</span>
            <span className="sr-only">: {items[front]?.title}</span>
          </p>
          <button type="button" onClick={next} aria-label={labels.next} className={ringBtn}>
            <ChevronLeft aria-hidden="true" className="size-5 ltr:rotate-180" />
          </button>
        </div>
      </div>

      {/* Outside the region, so its arrow keys don't turn the cylinder behind the open certificate */}
      <AnimatePresence>{viewing ? <CertViewer key={viewing.id} cert={viewing} closeLabel={labels.close} onClose={closeViewer} /> : null}</AnimatePresence>
    </>
  );
}

/** Stand-in for a credential without a scan: its icon inside the logo's ring motif. */
function Emblem({ icon, front }: { icon: IconKey; front: boolean }) {
  return (
    <span className="relative grid size-full place-items-center bg-linear-to-b from-white/[0.08] to-white/[0.02]">
      <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" className="absolute size-[78%] max-h-full text-white/15">
        <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="0.6" />
        <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1.2 2.6" />
        <circle cx="50" cy="50" r="46" stroke="var(--color-gold)" strokeWidth="1" strokeLinecap="round" pathLength={100} strokeDasharray="18 100" />
      </svg>
      <span
        className={cn(
          'relative grid size-20 place-items-center rounded-full ring-1 transition-colors duration-500 ring-inset',
          front ? 'bg-gold text-ink ring-gold' : 'bg-white/10 text-gold ring-white/25',
        )}
      >
        <DataIcon name={icon} className="size-8" />
      </span>
    </span>
  );
}

/** The certificate full size over a dimmed page. Esc / backdrop / close button dismiss it. */
function CertViewer({ cert, closeLabel, onClose }: { cert: CertView; closeLabel: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      // The close button is the only control inside — keep focus from escaping behind the viewer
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
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto p-4 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button type="button" tabIndex={-1} aria-label={closeLabel} onClick={onClose} className="absolute inset-0 cursor-zoom-out bg-ink/85 backdrop-blur-md" />
      <m.figure
        role="dialog"
        aria-modal="true"
        aria-label={cert.title}
        className="relative flex max-w-full flex-col items-center"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="relative block rounded-[1.5rem] bg-white/10 p-2 ring-1 ring-white/20 ring-inset sm:p-2.5">
          <img
            src={cert.image}
            alt={cert.title}
            width={960}
            height={1280}
            className="block h-auto max-h-[74svh] w-auto max-w-[min(100%,42rem)] rounded-[1.1rem] bg-paper object-contain"
          />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="absolute -end-3 -top-3 grid size-11 place-items-center rounded-full bg-white text-ink shadow-float transition hover:bg-gold sm:-end-4 sm:-top-4"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </span>
        <figcaption className="mt-5 max-w-xl text-center text-white">
          <span className="block font-sans text-lg leading-relaxed font-bold sm:text-xl">{cert.title}</span>
          <span className="mt-1 block text-sm text-gold">
            {cert.issuer}
            {cert.badge ? <span className="text-white/60"> · {cert.badge}</span> : null}
          </span>
        </figcaption>
      </m.figure>
    </m.div>,
    document.body,
  );
}
