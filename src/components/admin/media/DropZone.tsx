'use client';

import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DropZoneProps {
  accept: string;
  disabled?: boolean;
  onFile: (file: File) => void;
  className?: string;
  children: (open: () => void, dragging: boolean) => ReactNode;
  label: string;
}

/** Drag a file from the computer onto it, or click to browse. */
export function DropZone({ accept, disabled, onFile, className, children, label }: DropZoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const open = () => !disabled && input.current?.click();

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn('relative', dragging && 'ring-4 ring-gold/40', className)}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-label={label}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
      {children(open, dragging)}
    </div>
  );
}

export function UploadProgress({ value, onCancel }: { value: number; onCancel: () => void }) {
  const percent = Math.round(value * 100);
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-[inherit] bg-white/90 p-4 backdrop-blur-sm">
      <p className="text-sm font-extrabold text-ink">جارٍ الرفع… {percent}%</p>
      <div className="h-2 w-full max-w-56 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gold transition-[width] duration-200" style={{ width: `${percent}%` }} />
      </div>
      <button type="button" onClick={onCancel} className="text-xs font-bold text-stone-500 underline underline-offset-4 hover:text-red-600">
        إلغاء الرفع
      </button>
    </div>
  );
}
