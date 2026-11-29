'use client';

import { useEffect, useMemo, useRef } from 'react';
import { deleteMedia, storageObjectFromUrl } from '@/lib/supabase/cms';

/**
 * Keeps Supabase Storage free of orphaned files while a form is being edited:
 *  - a file uploaded and then replaced/removed before saving → deleted right away
 *  - the record's ORIGINAL file that was replaced/removed   → deleted only after a successful save
 *  - files uploaded but never saved (cancel / close)         → deleted on discard / unmount
 */
export interface MediaTracker {
  /** A new file was uploaded, replacing `previous` (if any). */
  uploaded: (url: string, previous?: string) => void;
  /** The current file was removed from the form. */
  removed: (url: string) => void;
  /** After the record was saved: delete the originals that are no longer used. */
  commit: () => Promise<void>;
  /** The edit was abandoned: delete everything uploaded during it. */
  discard: () => Promise<void>;
}

export function useMediaTracker(): MediaTracker {
  const fresh = useRef(new Set<string>());
  const dropped = useRef(new Set<string>());

  const tracker = useMemo<MediaTracker>(() => {
    const release = (url?: string) => {
      if (!url || !storageObjectFromUrl(url)) return;
      if (fresh.current.has(url)) {
        // Uploaded in this session and already superseded — never saved anywhere
        fresh.current.delete(url);
        void deleteMedia([url]);
      } else {
        dropped.current.add(url);
      }
    };
    return {
      uploaded: (url, previous) => {
        fresh.current.add(url);
        release(previous);
      },
      removed: (url) => release(url),
      commit: async () => {
        const urls = [...dropped.current];
        fresh.current.clear();
        dropped.current.clear();
        await deleteMedia(urls);
      },
      discard: async () => {
        const urls = [...fresh.current];
        fresh.current.clear();
        dropped.current.clear();
        await deleteMedia(urls);
      },
    };
  }, []);

  // Leaving the page with unsaved uploads → clean them up
  useEffect(() => () => void tracker.discard(), [tracker]);

  return tracker;
}

/** Every Storage URL referenced anywhere inside a row (columns + nested JSON). */
export function collectMedia(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    if (storageObjectFromUrl(value)) out.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectMedia(v, out));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => collectMedia(v, out));
  }
  return out;
}
