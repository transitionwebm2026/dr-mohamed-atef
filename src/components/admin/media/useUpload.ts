'use client';

import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { describeError, uploadMedia, validateMedia, type MediaKind } from '@/lib/supabase/cms';
import type { MediaTracker } from './useMediaTracker';

/** Upload state for one slot: progress, cancel, validation + toasts. */
export function useUpload(kind: MediaKind, folder: string, tracker?: MediaTracker) {
  const [progress, setProgress] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);

  const upload = useCallback(
    async (file: File, previous?: string): Promise<string | null> => {
      const problem = validateMedia(file, kind);
      if (problem) {
        toast.error(problem);
        return null;
      }
      controller.current = new AbortController();
      setProgress(0);
      try {
        const { url } = await uploadMedia(file, kind, {
          folder,
          signal: controller.current.signal,
          onProgress: (f) => setProgress(f),
        });
        tracker?.uploaded(url, previous);
        toast.success(kind === 'image' ? 'تم رفع الصورة' : 'تم رفع الفيديو', { description: 'لا تنسَ الضغط على "حفظ".' });
        return url;
      } catch (error) {
        if ((error as { code?: string }).code !== 'aborted') toast.error('تعذر رفع الملف', { description: describeError(error) });
        return null;
      } finally {
        controller.current = null;
        setProgress(null);
      }
    },
    [kind, folder, tracker],
  );

  const cancel = useCallback(() => controller.current?.abort(), []);

  return { upload, progress, uploading: progress !== null, cancel };
}
