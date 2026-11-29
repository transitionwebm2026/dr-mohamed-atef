import type { Metadata } from 'next';
import { ServicesModule } from '@/components/admin/modules/ServicesModule';

export const metadata: Metadata = { title: 'الخدمات والعمليات' };

export default function Page() {
  return <ServicesModule />;
}
