import type { Metadata } from 'next';
import { PagesModule } from '@/components/admin/modules/PagesModule';

export const metadata: Metadata = { title: 'نصوص وصور الصفحات' };

export default function Page() {
  return <PagesModule />;
}
