'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from './ui';

interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(async () => false);

/** `const confirm = useConfirm(); if (await confirm({ title: 'حذف؟' })) …` */
export function useConfirm(): Confirm {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>(
    (next) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );

  const settle = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  const danger = (options?.tone ?? 'danger') === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(options)}
        onClose={() => settle(false)}
        size="sm"
        title={
          <span className="flex items-center gap-3">
            <span className={danger ? 'grid size-9 place-items-center rounded-full bg-red-50 text-red-600' : 'grid size-9 place-items-center rounded-full bg-gold-50 text-amber-700'}>
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            {options?.title}
          </span>
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => settle(false)}>
              {options?.cancelLabel ?? 'إلغاء'}
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} onClick={() => settle(true)}>
              {options?.confirmLabel ?? (danger ? 'نعم، احذف' : 'تأكيد')}
            </Button>
          </>
        }
      >
        <div className="text-sm leading-loose text-stone-600">{options?.message ?? 'لا يمكن التراجع عن هذه الخطوة.'}</div>
      </Modal>
    </ConfirmContext.Provider>
  );
}
