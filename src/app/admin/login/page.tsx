import type { Metadata } from 'next';
import { LoginScreen } from '@/components/admin/LoginScreen';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default function AdminLoginPage() {
  return <LoginScreen />;
}
