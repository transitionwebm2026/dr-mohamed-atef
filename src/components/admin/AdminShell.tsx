'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Clapperboard,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Newspaper,
  PanelsTopLeft,
  Settings2,
  Stethoscope,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdminAuth } from './AdminAuth';

export const ADMIN_NAV: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { href: '/admin/', label: 'لوحة الملخص', hint: 'نظرة عامة وإجراءات سريعة', icon: LayoutDashboard },
  { href: '/admin/pages/', label: 'نصوص وصور الصفحات', hint: 'البانرات والعناوين والأزرار', icon: PanelsTopLeft },
  { href: '/admin/services/', label: 'الخدمات والعمليات', hint: 'الأقسام والعمليات الفرعية', icon: Stethoscope },
  { href: '/admin/videos/', label: 'مكتبة الفيديوهات', hint: 'ريلز طولية وأفلام عرضية', icon: Clapperboard },
  { href: '/admin/articles/', label: 'المقالات الطبية', hint: 'كتابة وتعديل المقالات', icon: Newspaper },
  { href: '/admin/reviews/', label: 'آراء المرضى', hint: 'التقييمات والسلايدر', icon: MessageSquareQuote },
  { href: '/admin/faqs/', label: 'الأسئلة الشائعة والأرقام', hint: 'الأسئلة وعدادات الإنجازات', icon: HelpCircle },
  { href: '/admin/settings/', label: 'الهيدر والفوتر والتواصل', hint: 'الروابط والعيادات والشعار', icon: Settings2 },
];

const strip = (p: string) => p.replace(/\/+$/, '') || '/';

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = strip(usePathname() ?? '/admin');
  const { email, signOut } = useAdminAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const nav = (
    <nav aria-label="أقسام لوحة التحكم" className="grid gap-1">
      {ADMIN_NAV.map((item) => {
        const active = strip(item.href) === pathname;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
              active ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white',
            )}
          >
            <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', active ? 'bg-gold text-ink' : 'bg-white/5 text-white/70 group-hover:text-gold')}>
              <Icon className="size-[1.05rem]" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{item.label}</span>
              <span className="block truncate text-[0.7rem] text-white/40">{item.hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/admin/" className="flex items-center gap-3 px-2 pt-2">
        <img src="/images/brand/logo-mark.webp" alt="" width={40} height={41} className="size-10 object-contain" />
        <span>
          <span className="block text-sm font-extrabold text-white">لوحة تحكم الموقع</span>
          <span className="block text-[0.7rem] text-white/45">د. محمد عاطف الكردي</span>
        </span>
      </Link>
      {nav}
      <div className="mt-auto grid gap-2 border-t border-white/10 pt-4">
        <a
          href="/ar/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl bg-gold px-3 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-gold-600"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          عرض الموقع المباشر
        </a>
        <p className="truncate px-2 text-center text-[0.7rem] text-white/45" dir="ltr" title={email}>
          {email}
        </p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-white/70 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh overflow-y-auto bg-ink lg:block">{sidebar}</aside>

      {/* Mobile top bar + drawer */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-ink px-4 py-3 lg:hidden">
        <span className="text-sm font-extrabold text-white">لوحة تحكم الموقع</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="فتح القائمة"
          aria-expanded={open}
          className="grid size-10 place-items-center rounded-xl bg-white/10 text-white"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </header>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="إغلاق القائمة" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-[85%] max-w-xs overflow-y-auto bg-ink">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق القائمة"
              className="absolute end-3 top-3 grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
