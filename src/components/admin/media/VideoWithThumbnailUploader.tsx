'use client';

import { Clapperboard, RefreshCw, Trash2 } from 'lucide-react';
import { YouTubeIcon } from '@/components/shared/BrandIcons';
import { MEDIA_RULES } from '@/lib/supabase/cms';
import { youtubeId } from '@/lib/cms/text';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { Badge, Button, Field, TextInput } from '../ui';
import { DropZone, UploadProgress } from './DropZone';
import { ImageUploader } from './ImageUploader';
import type { MediaTracker } from './useMediaTracker';
import { useUpload } from './useUpload';

export interface VideoValue {
  video: string;
  thumbnail: string;
  youtube?: string;
}

interface VideoWithThumbnailUploaderProps {
  value: VideoValue;
  onChange: (patch: Partial<VideoValue>) => void;
  orientation: 'vertical' | 'horizontal';
  tracker?: MediaTracker;
  /** Show the optional "or a YouTube link" field. */
  allowYoutube?: boolean;
  /** Thumbnail the website shows while empty (built-in content). */
  builtInThumbnail?: string;
  thumbnailRequired?: boolean;
}

/**
 * One card, two slots:
 *   1. the video file (MP4 / WebM / MOV) → `videos` bucket, with a progress bar and an inline player
 *   2. its cover image (9:16 or 16:9)  → `images` bucket — required, so the website always shows a
 *      light, crisp thumbnail and only loads the video when the visitor presses play.
 */
export function VideoWithThumbnailUploader({
  value,
  onChange,
  orientation,
  tracker,
  allowYoutube = true,
  builtInThumbnail,
  thumbnailRequired = true,
}: VideoWithThumbnailUploaderProps) {
  const vertical = orientation === 'vertical';
  const { upload, progress, uploading, cancel } = useUpload('video', vertical ? 'reels' : 'films', tracker);
  const confirm = useConfirm();
  const ytId = youtubeId(value.youtube);

  const pick = async (file: File) => {
    const url = await upload(file, value.video || undefined);
    if (url) onChange({ video: url });
  };

  const removeVideo = async () => {
    const ok = await confirm({ title: 'إزالة ملف الفيديو؟', message: 'سيُحذف الملف من التخزين بعد الحفظ.', confirmLabel: 'نعم، أزل الفيديو' });
    if (!ok) return;
    tracker?.removed(value.video);
    onChange({ video: '' });
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 sm:p-5">
      <div className={cn('grid gap-5', vertical ? 'sm:grid-cols-2' : 'lg:grid-cols-[1.4fr_1fr]')}>
        {/* Slot 1 — video file */}
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-ink">1 · ملف الفيديو</span>
            {value.video ? <Badge tone="green">تم الرفع</Badge> : ytId ? <Badge tone="blue">رابط يوتيوب</Badge> : <Badge>لم يُرفع بعد</Badge>}
          </div>
          <DropZone accept={MEDIA_RULES.video.accept} disabled={uploading} onFile={pick} label="ملف الفيديو" className="grid gap-2 rounded-2xl">
            {(open, dragging) => (
              <>
              <div
                className={cn(
                  'relative overflow-hidden rounded-2xl border-2 border-dashed bg-stone-900/95',
                  vertical ? 'mx-auto aspect-[9/16] w-full max-w-64' : 'aspect-video',
                  dragging ? 'border-gold' : 'border-stone-300',
                )}
              >
                {value.video ? (
                  // Inline preview player (metadata only until played)
                  <video key={value.video} src={value.video} poster={value.thumbnail || undefined} controls preload="metadata" className="absolute inset-0 size-full object-contain" />
                ) : ytId ? (
                  <img src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`} alt="" className="absolute inset-0 size-full object-cover opacity-80" />
                ) : (
                  <button type="button" onClick={open} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stone-50 p-4 text-center">
                    <span className="grid size-11 place-items-center rounded-full bg-white text-gold-600 shadow-card">
                      <Clapperboard className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold text-ink">اسحب الفيديو هنا أو اضغط للاختيار</span>
                    <span className="text-xs text-stone-500">{MEDIA_RULES.video.label}</span>
                  </button>
                )}
                {progress !== null ? <UploadProgress value={progress} onCancel={cancel} /> : null}
                {dragging ? <span className="absolute inset-0 grid place-items-center bg-gold-50/90 text-sm font-extrabold text-ink">أفلت الفيديو لرفعه</span> : null}
              </div>
              {(value.video || ytId) && !uploading ? (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" icon={<RefreshCw />} onClick={open}>
                    {value.video ? 'استبدال الفيديو' : 'رفع ملف بدلًا من يوتيوب'}
                  </Button>
                  {value.video ? (
                    <Button size="sm" variant="secondary" icon={<Trash2 />} onClick={removeVideo} className="text-red-600">
                      إزالة
                    </Button>
                  ) : null}
                </div>
              ) : null}
              </>
            )}
          </DropZone>
        </div>

        {/* Slot 2 — thumbnail */}
        <ImageUploader
          label={`2 · صورة الغلاف (${vertical ? '9:16 طولية' : '16:9 عرضية'})`}
          value={value.thumbnail}
          onChange={(thumbnail) => onChange({ thumbnail })}
          aspect={vertical ? '9/16' : '16/9'}
          folder="thumbnails"
          builtIn={builtInThumbnail}
          tracker={tracker}
          required={thumbnailRequired}
          className={vertical ? 'mx-auto w-full max-w-64 sm:max-w-none' : undefined}
          hint="تظهر للزائر قبل الضغط على تشغيل، فتفتح الصفحة بسرعة دون تحميل الفيديو."
        />
      </div>

      {allowYoutube ? (
        <Field
          className="mt-5"
          label={
            <span className="inline-flex items-center gap-2">
              <YouTubeIcon className="size-4 text-red-600" /> أو رابط يوتيوب (اختياري)
            </span>
          }
          hint={value.video ? 'الملف المرفوع له الأولوية — يُستخدم رابط يوتيوب فقط إذا لم يكن هناك ملف.' : 'بديل لرفع الملف — مفيد للفيديوهات الطويلة.'}
        >
          <TextInput
            dir="ltr"
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=…"
            value={value.youtube ?? ''}
            onChange={(e) => onChange({ youtube: e.target.value })}
          />
        </Field>
      ) : null}
    </div>
  );
}
