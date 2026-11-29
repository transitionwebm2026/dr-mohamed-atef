import type { Metadata } from 'next';
import { ArticlesModule } from '@/components/admin/modules/ArticlesModule';

export const metadata: Metadata = { title: 'المقالات الطبية' };

export default function Page() {
  return <ArticlesModule />;
}
