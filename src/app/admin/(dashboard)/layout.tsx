import type { ReactNode } from 'react';
import { AdminAuthGuard } from '@/components/admin/AdminAuth';
import { AdminShell } from '@/components/admin/AdminShell';

/** Every dashboard page: signed-in admins only (checked in the browser), inside the sidebar shell. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AdminAuthGuard>
      <AdminShell>{children}</AdminShell>
    </AdminAuthGuard>
  );
}
