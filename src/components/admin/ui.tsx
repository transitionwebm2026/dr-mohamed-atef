'use client';

import Link from 'next/link';
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Star, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─── Buttons ──────────────────────────────────────────────────────────── */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-ink-800 shadow-sm',
  gold: 'bg-gold text-ink hover:bg-gold-600 shadow-sm',
  secondary: 'bg-white text-ink ring-1 ring-inset ring-stone-300 hover:bg-stone-50',
  ghost: 'text-stone-600 hover:bg-stone-100 hover:text-ink',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
};

const sizes = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: keyof typeof sizes;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, icon, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl font-bold whitespace-nowrap transition-colors duration-200 disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
});

export function LinkButton({
  href,
  variant = 'secondary',
  size = 'md',
  icon,
  external,
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: keyof typeof sizes;
  icon?: ReactNode;
  external?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const classes = cn(
    'inline-flex shrink-0 items-center justify-center rounded-xl font-bold whitespace-nowrap transition-colors duration-200 [&_svg]:size-4 [&_svg]:shrink-0',
    variants[variant],
    sizes[size],
    className,
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({
  label,
  icon,
  onClick,
  tone = 'default',
  disabled,
  className,
}: {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-lg transition-colors disabled:opacity-35 [&_svg]:size-4',
        tone === 'danger' ? 'text-red-600 hover:bg-red-50' : 'text-stone-500 hover:bg-stone-100 hover:text-ink',
        className,
      )}
    >
      {icon}
    </button>
  );
}

/* ─── Layout ───────────────────────────────────────────────────────────── */

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold text-ink sm:text-[1.7rem]">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('min-w-0 rounded-2xl border border-stone-200 bg-white shadow-card', className)}>
      {title || actions ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title ? <h2 className="text-base font-extrabold text-ink">{title}</h2> : null}
            {description ? <p className="mt-1 text-xs leading-relaxed text-stone-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn('p-5 sm:p-6', bodyClassName)}>{children}</div>
    </section>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'gold' | 'green' | 'red' | 'blue'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-stone-100 text-stone-600',
    gold: 'bg-gold-50 text-amber-800 ring-1 ring-inset ring-gold/40',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700',
    blue: 'bg-sky-50 text-sky-700',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-bold', tones[tone])}>{children}</span>;
}

export function Spinner({ label = 'جارٍ التحميل…', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-3 py-16 text-sm font-bold text-stone-500', className)}>
      <Loader2 className="size-5 animate-spin text-gold-600" aria-hidden="true" />
      {label}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/60 px-6 py-12 text-center">
      {icon ? <span className="mb-4 grid size-12 place-items-center rounded-full bg-white text-gold-600 shadow-card [&_svg]:size-5">{icon}</span> : null}
      <p className="font-extrabold text-ink">{title}</p>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-stone-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/* ─── Form controls ────────────────────────────────────────────────────── */

const controlBase =
  'block w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-ink shadow-xs transition placeholder:text-stone-400 focus:border-gold focus:ring-4 focus:ring-gold/20 focus:outline-none disabled:bg-stone-100';

export function Field({
  label,
  hint,
  error,
  htmlFor,
  required,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('grid min-w-0 content-start gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-bold text-ink">
        {label}
        {required ? <span className="ms-1 text-red-600">*</span> : null}
      </label>
      {children}
      {error ? <p className="text-xs font-bold text-red-600">{error}</p> : hint ? <p className="text-xs leading-relaxed text-stone-500">{hint}</p> : null}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextInput({ className, ...props }, ref) {
  return <input ref={ref} className={cn(controlBase, 'h-11', className)} {...props} />;
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea(
  { className, rows = 3, ...props },
  ref,
) {
  return <textarea ref={ref} rows={rows} className={cn(controlBase, 'resize-y py-2.5 leading-relaxed', className)} {...props} />;
});

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlBase, 'h-11 pe-9', className)} {...props}>
      {children}
    </select>
  );
}

type Draft = Record<string, unknown>;

/**
 * Arabic + English side by side for one bilingual column pair (`<name>_ar` / `<name>_en`).
 */
export function BiField({
  label,
  name,
  draft,
  onChange,
  multiline = false,
  rows,
  hint,
  required,
  placeholder,
}: {
  label: string;
  name: string;
  draft: Draft;
  onChange: (patch: Draft) => void;
  multiline?: boolean;
  rows?: number;
  hint?: ReactNode;
  required?: boolean;
  placeholder?: { ar?: string; en?: string };
}) {
  const id = useId();
  const value = (lang: 'ar' | 'en') => {
    const v = draft[`${name}_${lang}`];
    return Array.isArray(v) ? v.join('\n') : String(v ?? '');
  };
  const control = (lang: 'ar' | 'en') => {
    const common = {
      id: `${id}-${lang}`,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      lang,
      value: value(lang),
      placeholder: placeholder?.[lang],
      'aria-label': `${label} — ${lang === 'ar' ? 'العربية' : 'English'}`,
    } as const;
    return multiline ? (
      <TextArea {...common} rows={rows ?? 4} onChange={(e) => onChange({ [`${name}_${lang}`]: e.target.value })} />
    ) : (
      <TextInput {...common} onChange={(e) => onChange({ [`${name}_${lang}`]: e.target.value })} />
    );
  };

  return (
    <fieldset className="grid min-w-0 gap-1.5">
      <legend className="mb-1.5 text-sm font-bold text-ink">
        {label}
        {required ? <span className="ms-1 text-red-600">*</span> : null}
      </legend>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-1">
          <span className="text-[0.7rem] font-bold text-stone-400">العربية</span>
          {control('ar')}
        </div>
        <div className="grid gap-1">
          <span className="text-[0.7rem] font-bold text-stone-400" dir="ltr">
            English
          </span>
          {control('en')}
        </div>
      </div>
      {hint ? <p className="text-xs leading-relaxed text-stone-500">{hint}</p> : null}
    </fieldset>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn('flex cursor-pointer items-start gap-3', disabled && 'cursor-not-allowed opacity-60')}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200',
          checked ? 'bg-emerald-500' : 'bg-stone-300',
        )}
      >
        <span
          className={cn(
            'inline-block size-5 rounded-full bg-white shadow transition-transform duration-200',
            checked ? 'ltr:translate-x-[1.375rem] rtl:-translate-x-[1.375rem]' : 'ltr:translate-x-0.5 rtl:-translate-x-0.5',
          )}
        />
      </button>
      <span className="grid gap-0.5">
        <span className="text-sm font-bold text-ink">{label}</span>
        {description ? <span className="text-xs leading-relaxed text-stone-500">{description}</span> : null}
      </span>
    </label>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div role="radiogroup" aria-label="التقييم" className="flex items-center gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} من 5`}
          onClick={() => onChange(n)}
          className="rounded-md p-0.5 transition-transform hover:scale-110"
        >
          <Star className={cn('size-7', n <= value ? 'fill-gold text-gold' : 'text-stone-300')} />
        </button>
      ))}
    </div>
  );
}

export function Tabs<K extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: K; label: string; icon?: ReactNode; count?: number }[];
  active: K;
  onChange: (key: K) => void;
}) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-2xl border border-stone-200 bg-white p-1 shadow-card">
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.key)}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold whitespace-nowrap transition-colors [&_svg]:size-4',
              selected ? 'bg-ink text-white' : 'text-stone-600 hover:bg-stone-100',
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined ? (
              <span className={cn('rounded-full px-1.5 text-[0.7rem]', selected ? 'bg-white/20' : 'bg-stone-100')}>{tab.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Modal ────────────────────────────────────────────────────────────── */

/** Open modals, innermost last — Escape only closes the top one (e.g. a confirm over an editor). */
const modalStack: string[] = [];

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Latest onClose without re-running the open/focus effect on every parent render
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    modalStack.push(titleId);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === titleId) {
        e.stopPropagation();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>('input, textarea, select, button:not([data-close])')?.focus();
    }, 30);
    return () => {
      const index = modalStack.lastIndexOf(titleId);
      if (index !== -1) modalStack.splice(index, 1);
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = overflow;
      window.clearTimeout(timer);
      previous?.focus?.();
    };
  }, [open, titleId]);

  if (!open || typeof document === 'undefined') return null;

  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn('flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', widths[size])}
      >
        <header className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-extrabold text-ink">
              {title}
            </h2>
            {description ? <p className="mt-1 text-xs leading-relaxed text-stone-500">{description}</p> : null}
          </div>
          <IconButton label="إغلاق" icon={<X />} onClick={onClose} />
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
        {footer ? <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 bg-stone-50/70 px-5 py-3.5 sm:px-7">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
