'use client';

import type { ReactNode } from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { MEDIA_RULES } from '@/lib/supabase/cms';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { Badge, Button } from '../ui';
import { DropZone, UploadProgress } from './DropZone';
import type { MediaTracker } from './useMediaTracker';
import { useUpload } from './useUpload';

export type Aspect = '16/9' | '9/16' | '1/1' | '4/5' | '3/4' | '21/9' | '4/3' | '3/1';

const aspectClass: Record<Aspect, string> = {
  '16/9': 'aspect-video',
  '9/16': 'aspect-[9/16]',
  '1/1': 'aspect-square',
  '4/5': 'aspect-[4/5]',
  '3/4': 'aspect-[3/4]',
  '21/9': 'aspect-[21/9]',
  '4/3': 'aspect-[4/3]',
  '3/1': 'aspect-[3/1]',
};

export interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: ReactNode;
  hint?: string;
  /** Sub-folder in the `images` bucket. */
  folder?: string;
  aspect?: Aspect;
  /** What the website shows while this field is empty (built-in photo). */
  builtIn?: string;
  tracker?: MediaTracker;
  required?: boolean;
  /** Narrow preview (e.g. 9:16 thumbnails) */
  className?: string;
  contain?: boolean;
}

/**
 * Drag & drop / browse an image from the computer → `images` bucket.
 * Validates type + 5 MB, gives it a unique name, shows a progress bar and an instant preview,
 * and offers Replace / Remove (remove asks for confirmation).
 */
export function ImageUploader({
  value,
  onChange,
  label = 'الصورة',
  hint,
  folder = 'general',
  aspect = '16/9',
  builtIn,
  tracker,
  required,
  className,
  contain = false,
}: ImageUploaderProps) {
  const { upload, progress, uploading, cancel } = useUpload('image', folder, tracker);
  const confirm = useConfirm();
  const preview = value || builtIn || '';
  const usingBuiltIn = !value && Boolean(builtIn);
  // A picture that ships with the website (e.g. /images/…), not an upload: removing it deletes nothing
  const siteFile = value.startsWith('/');

  const pick = async (file: File) => {
    const url = await upload(file, value || undefined);
    if (url) onChange(url);
  };

  const remove = async () => {
    const ok = await confirm({
      title: 'إزالة الصورة؟',
      message: builtIn
        ? 'سيعود الموقع لعرض الصورة الافتراضية بعد الحفظ.'
        : siteFile
          ? 'ستختفي الصورة من الموقع بعد الحفظ.'
          : 'سيتم حذف الصورة من التخزين بعد الحفظ.',
      confirmLabel: 'نعم، أزل الصورة',
    });
    if (!ok) return;
    tracker?.removed(value);
    onChange('');
  };

  return (
    <div className={cn('grid content-start gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-ink">
          {label}
          {required ? <span className="ms-1 text-red-600">*</span> : null}
        </span>
        {usingBuiltIn ? (
          <Badge>الصورة الافتراضية للموقع</Badge>
        ) : siteFile ? (
          <Badge>صورة الموقع الأصلية</Badge>
        ) : value ? (
          <Badge tone="green">صورة مرفوعة</Badge>
        ) : null}
      </div>

      <DropZone accept={MEDIA_RULES.image.accept} disabled={uploading} onFile={pick} label={typeof label === 'string' ? label : 'الصورة'} className="rounded-2xl">
        {(open, dragging) => (
          <div
            className={cn(
              'group relative overflow-hidden rounded-2xl border-2 border-dashed bg-stone-50 transition-colors',
              aspectClass[aspect],
              dragging ? 'border-gold bg-gold-50' : preview ? 'border-stone-200' : 'border-stone-300 hover:border-gold',
            )}
          >
            {preview ? (
              <img src={preview} alt="" className={cn('absolute inset-0 size-full', contain ? 'object-contain p-3' : 'object-cover', usingBuiltIn && 'opacity-60 grayscale-[35%]')} />
            ) : (
              <button type="button" onClick={open} className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
                <span className="grid size-11 place-items-center rounded-full bg-white text-gold-600 shadow-card">
                  <ImagePlus className="size-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-ink">اسحب الصورة هنا أو اضغط للاختيار</span>
                <span className="text-xs text-stone-500">{MEDIA_RULES.image.label}</span>
              </button>
            )}
            {progress !== null ? <UploadProgress value={progress} onCancel={cancel} /> : null}
            {dragging ? (
              <span className="absolute inset-0 grid place-items-center bg-gold-50/90 text-sm font-extrabold text-ink">أفلت الصورة لرفعها</span>
            ) : null}
            {preview && !uploading ? (
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-2 bg-linear-to-t from-black/55 to-transparent p-3 pt-8">
                <Button size="sm" variant="secondary" icon={value ? <RefreshCw /> : <ImagePlus />} onClick={open}>
                  {value ? 'استبدال' : 'رفع صورة'}
                </Button>
                {value ? (
                  <Button size="sm" variant="secondary" icon={<Trash2 />} onClick={remove} className="text-red-600">
                    إزالة
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </DropZone>
      {hint ? <p className="text-xs leading-relaxed text-stone-500">{hint}</p> : null}
    </div>
  );
}
