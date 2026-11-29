'use client';

import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { AdminAuthProvider } from './AdminAuth';
import { ConfirmProvider } from './ConfirmDialog';

export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <AdminAuthProvider>
      <ConfirmProvider>
        {children}
        <Toaster dir="rtl" position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: 'var(--font-almarai)' } }} />
      </ConfirmProvider>
    </AdminAuthProvider>
  );
}
