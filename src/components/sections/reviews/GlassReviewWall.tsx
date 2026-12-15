'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { BadgeCheck } from 'lucide-react';
import { t } from '@/lib/format';
import { useReviewViews } from '@/lib/cms/live';
import { GlassCard } from '@/components/shared/glass/GlassCard';
import { QuoteMark, StarRating, type ReviewCardData } from '@/components/shared/ReviewCard';

interface GlassReviewWallProps {
  /** Built-in reviews — replaced by every review in the CMS (in their sort order) once live. */
  reviews: ReviewCardData[];
  /** `rating` = "Rating: {n} of 5" template. */
  labels: { verified: string; rating: string };
}

/** Columns per breakpoint: phones 1, md 2, lg 3 (Tailwind's md / lg). */
function useColumnCount(): number {
  const [count, setCount] = useState(3);
  useEffect(() => {
    const md = window.matchMedia('(min-width: 768px)');
    const lg = window.matchMedia('(min-width: 1024px)');
    const update = () => setCount(lg.matches ? 3 : md.matches ? 2 : 1);
    update();
    md.addEventListener('change', update);
    lg.addEventListener('change', update);
    return () => {
      md.removeEventListener('change', update);
      lg.removeEventListener('change', update);
    };
  }, []);
  return count;
}

/** Rough slab height from its text — used until the real slabs have been measured. */
const estimate = (review: ReviewCardData) => 230 + review.text.length * 0.6;

/** Vertical gap between slabs in a column (gap-12 = 3rem) — part of each slab's share of the height. */
const SLAB_GAP = 48;
/** Up to this many reviews the best split is searched exhaustively; beyond it a greedy split is used. */
const EXACT_LIMIT = 11;

/** Column index for each weight, so the tallest column is as short as possible. */
function splitWeights(weights: number[], count: number): number[] {
  const byWeight = weights.map((w, i) => i).sort((a, b) => weights[b]! - weights[a]!);
  const greedy = () => {
    const heights = new Array<number>(count).fill(0);
    const out = new Array<number>(weights.length).fill(0);
    for (const i of byWeight) {
      const col = heights.indexOf(Math.min(...heights));
      out[i] = col;
      heights[col]! += weights[i]!;
    }
    return out;
  };
  if (weights.length > EXACT_LIMIT) return greedy();

  // Depth-first over every assignment (heaviest first), pruning branches that can't beat the best
  let best = greedy();
  let bestMax = Math.max(...best.reduce((h, col, i) => ((h[col]! += weights[i]!), h), new Array<number>(count).fill(0)));
  const heights = new Array<number>(count).fill(0);
  const current = new Array<number>(weights.length).fill(0);
  const visit = (k: number) => {
    if (k === byWeight.length) {
      const max = Math.max(...heights);
      if (max < bestMax - 0.5) {
        bestMax = max;
        best = [...current];
      }
      return;
    }
    const i = byWeight[k]!;
    const tried = new Set<number>();
    for (let col = 0; col < count; col++) {
      // Columns of equal height are interchangeable — try only one of them
      if (tried.has(heights[col]!)) continue;
      tried.add(heights[col]!);
      if (heights[col]! + weights[i]! >= bestMax) continue;
      heights[col]! += weights[i]!;
      current[i] = col;
      visit(k + 1);
      heights[col]! -= weights[i]!;
    }
  };
  visit(0);
  return best;
}

/**
 * Deal the reviews into columns that end at about the same height. Within a column the reviews
 * keep their order, and the column holding the first review comes first.
 */
function balance(reviews: ReviewCardData[], count: number, measured: Record<string, number>) {
  const items = reviews.map((review, index) => ({ review, index }));
  if (count <= 1) return [items];
  const assignment = splitWeights(
    reviews.map((r) => (measured[r.id] ?? estimate(r)) + SLAB_GAP),
    count,
  );
  const columns = Array.from({ length: count }, (_, c) => items.filter(({ index }) => assignment[index] === c));
  return columns.filter((col) => col.length > 0).sort((a, b) => a[0]!.index - b[0]!.index);
}

/**
 * Real slab heights by review id, re-read when the wall is resized. Every column has the same
 * width, so a slab's height doesn't depend on which column it lands in and this settles at once.
 */
function useSlabHeights(wall: RefObject<HTMLDivElement | null>) {
  const [heights, setHeights] = useState<Record<string, number>>({});
  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    const read = () => {
      const next: Record<string, number> = {};
      el.querySelectorAll<HTMLElement>('[data-review-id]').forEach((li) => {
        next[li.dataset.reviewId!] = li.offsetHeight;
      });
      setHeights((prev) => (Object.keys(next).every((k) => Math.abs((prev[k] ?? 0) - next[k]!) < 2) ? prev : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [wall]);
  return heights;
}

/**
 * Reviews as a wall of floating 3D glass slabs in balanced columns (1 / 2 / 3 by width) that
 * all start on the same line; every fourth slab is gold-tinted. Inside each slab the quote mark,
 * stars and patient float at different depths above the glass.
 */
export function GlassReviewWall({ reviews: builtIn, labels: rawLabels }: GlassReviewWallProps) {
  const reviews = useReviewViews(builtIn, 'all');
  const labels = { verified: rawLabels.verified, ratings: reviews.map((r) => t(rawLabels.rating, { n: r.rating })) };
  const wall = useRef<HTMLDivElement>(null);
  const count = useColumnCount();
  const heights = useSlabHeights(wall);
  const columns = useMemo(() => balance(reviews, count, heights), [reviews, count, heights]);

  return (
    <div ref={wall} className="mx-auto grid max-w-2xl grid-cols-1 items-start gap-8 pt-5 md:max-w-none md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-8">
      {columns.map((column, c) => (
        <ul key={c} className="grid content-start gap-10 md:gap-12">
          {column.map(({ review, index }) => (
            <li key={review.id} data-review-id={review.id}>
              <GlassCard tone="dark" gold={index % 4 === 1} maxTilt={12} delay={(index % 3) * 0.1} contentClassName="px-7 pt-10 pb-7 sm:px-8">
                <figure className="[transform-style:preserve-3d]">
                  <QuoteMark className="absolute -top-5 end-7 h-11 w-14 fill-gold drop-shadow-[0_10px_18px_rgb(255_183_1/0.45)] [transform:translateZ(70px)] rtl:-scale-x-100" />
                  <div className="[transform:translateZ(40px)]">
                    <StarRating rating={review.rating} label={labels.ratings[index] ?? ''} />
                  </div>
                  <blockquote className="mt-5 text-[1.02rem] leading-loose text-white/90 [transform:translateZ(26px)]">
                    <p>{review.text}</p>
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-white/15 pt-5 [transform:translateZ(52px)]">
                    <span
                      aria-hidden="true"
                      className="grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-br from-gold-300 to-gold-600 font-display text-lg font-semibold text-ink shadow-[0_10px_24px_-8px_rgb(255_183_1/0.8)] ring-2 ring-white/40"
                    >
                      {review.name.trim().charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 font-bold">
                        <span className="truncate">{review.name}</span>
                        <span title={labels.verified} className="inline-flex shrink-0">
                          <BadgeCheck aria-hidden="true" className="size-4 text-gold" />
                          <span className="sr-only">{labels.verified}</span>
                        </span>
                      </span>
                      {review.procedure ? <span className="mt-0.5 block truncate text-sm text-white/60">{review.procedure}</span> : null}
                    </span>
                  </figcaption>
                </figure>
              </GlassCard>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
