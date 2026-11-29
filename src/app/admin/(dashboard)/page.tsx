import type { Metadata } from 'next';
import { Overview } from '@/components/admin/modules/Overview';

export const metadata: Metadata = { title: 'لوحة الملخص' };

export default function Page() {
  return <Overview />;
}
