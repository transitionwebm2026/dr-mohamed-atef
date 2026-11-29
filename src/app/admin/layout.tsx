import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Almarai } from 'next/font/google';
import { AdminProviders } from '@/components/admin/AdminProviders';
import './admin.css';

const almarai = Almarai({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '700', '800'],
  display: 'swap',
  variable: '--font-almarai',
});

export const metadata: Metadata = {
  title: { default: 'لوحة التحكم', template: '%s | لوحة التحكم' },
  // Private area: never indexed (also disallowed in robots.txt)
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3a3a38',
  colorScheme: 'light',
};

/** Root layout of the CMS dashboard — Arabic, RTL, separate from the public site's layout. */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={almarai.variable}>
      <body>
        <AdminProviders>{children}</AdminProviders>
      </body>
    </html>
  );
}
