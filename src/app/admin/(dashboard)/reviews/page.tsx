import type { Metadata } from 'next';
import { ReviewsModule } from '@/components/admin/modules/ReviewsModule';

export const metadata: Metadata = { title: 'آراء المرضى' };

export default function Page() {
  return <ReviewsModule />;
}
