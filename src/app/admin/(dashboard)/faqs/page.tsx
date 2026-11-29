import type { Metadata } from 'next';
import { FaqsModule } from '@/components/admin/modules/FaqsModule';

export const metadata: Metadata = { title: 'الأسئلة الشائعة والأرقام' };

export default function Page() {
  return <FaqsModule />;
}
