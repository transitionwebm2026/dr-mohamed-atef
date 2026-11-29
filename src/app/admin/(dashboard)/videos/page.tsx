import type { Metadata } from 'next';
import { VideosModule } from '@/components/admin/modules/VideosModule';

export const metadata: Metadata = { title: 'مكتبة الفيديوهات' };

export default function Page() {
  return <VideosModule />;
}
