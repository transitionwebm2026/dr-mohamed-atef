import type { Metadata } from 'next';
import { SettingsModule } from '@/components/admin/modules/SettingsModule';

export const metadata: Metadata = { title: 'الهيدر والفوتر والتواصل' };

export default function Page() {
  return <SettingsModule />;
}
