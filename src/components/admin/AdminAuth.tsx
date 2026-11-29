'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, PlugZap, ShieldAlert } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { checkIsAdmin, describeError } from '@/lib/supabase/cms';
import { Button, Card, Spinner } from './ui';

type Status = 'unconfigured' | 'loading' | 'signed-out' | 'not-admin' | 'ready';

interface AdminAuthValue {
  status: Status;
  email: string;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function useAdminAuth(): AdminAuthValue {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return value;
}

async function client() {
  const { getSupabase } = await import('@/lib/supabase/client');
  return getSupabase();
}

/** Supabase Auth session for the dashboard (persisted in localStorage, refreshed automatically). */
export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(isSupabaseConfigured ? 'loading' : 'unconfigured');
  const [email, setEmail] = useState('');

  const evaluate = useCallback(async (sessionEmail: string | undefined) => {
    if (!sessionEmail) {
      setEmail('');
      setStatus('signed-out');
      return;
    }
    setEmail(sessionEmail);
    try {
      setStatus((await checkIsAdmin()) ? 'ready' : 'not-admin');
    } catch {
      setStatus('not-admin');
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void client().then(async (supabase) => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      await evaluate(data.session?.user.email);
      const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
          setEmail('');
          setStatus('signed-out');
        } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          // Never await Supabase calls inside this callback (it can deadlock) — defer instead
          window.setTimeout(() => void evaluate(session?.user.email), 0);
        }
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [evaluate]);

  const signIn = useCallback(
    async (address: string, password: string) => {
      try {
        const supabase = await client();
        const { data, error } = await supabase.auth.signInWithPassword({ email: address.trim(), password });
        if (error) {
          return /invalid login credentials/i.test(error.message)
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : /email not confirmed/i.test(error.message)
              ? 'لم يتم تأكيد هذا البريد بعد. أكّده من Supabase ثم حاول مرة أخرى.'
              : describeError(error);
        }
        await evaluate(data.user?.email);
        return null;
      } catch (error) {
        return describeError(error);
      }
    },
    [evaluate],
  );

  const signOut = useCallback(async () => {
    const supabase = await client();
    await supabase.auth.signOut();
    setEmail('');
    setStatus('signed-out');
  }, []);

  return <AdminAuthContext.Provider value={{ status, email, signIn, signOut }}>{children}</AdminAuthContext.Provider>;
}

/** Client-side guard for every dashboard page (static export → no server middleware). */
export function AdminAuthGuard({ children }: { children: ReactNode }) {
  const { status, email, signOut } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'signed-out') router.replace('/admin/login/');
  }, [status, router]);

  if (status === 'unconfigured') return <SetupNotice />;
  if (status === 'loading' || status === 'signed-out') return <Spinner className="min-h-svh" label="جارٍ التحقق من تسجيل الدخول…" />;
  if (status === 'not-admin') {
    return (
      <div className="grid min-h-svh place-items-center p-4">
        <Card className="w-full max-w-lg" bodyClassName="text-center">
          <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-lg font-extrabold">هذا الحساب لا يملك صلاحية الإدارة</h1>
          <p className="mt-2 text-sm leading-loose text-stone-500">
            تم تسجيل الدخول بـ <b dir="ltr">{email}</b> لكنه غير مضاف في جدول <code>admin_users</code>. أضِفه من Supabase ← SQL Editor:
          </p>
          <pre dir="ltr" className="mt-4 overflow-x-auto rounded-xl bg-stone-900 p-4 text-start text-xs text-stone-100">
            {`insert into public.admin_users (email) values ('${email.toLowerCase()}');`}
          </pre>
          <Button variant="secondary" className="mt-6" icon={<LogOut />} onClick={() => void signOut()}>
            تسجيل الخروج
          </Button>
        </Card>
      </div>
    );
  }
  return <>{children}</>;
}

export function SetupNotice() {
  return (
    <div className="grid min-h-svh place-items-center p-4">
      <Card className="w-full max-w-xl">
        <span className="mb-4 grid size-12 place-items-center rounded-full bg-gold-50 text-amber-700">
          <PlugZap className="size-5" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-extrabold">لوحة التحكم غير متصلة بـ Supabase بعد</h1>
        <ol className="mt-4 list-decimal space-y-2 ps-5 text-sm leading-loose text-stone-600">
          <li>
            نفّذ الملف <code dir="ltr">supabase/schema.sql</code> في Supabase ← SQL Editor.
          </li>
          <li>
            انسخ <b>Project URL</b> و<b>anon / publishable key</b> من Project Settings ← API إلى الملف <code dir="ltr">.env.local</code>:
          </li>
        </ol>
        <pre dir="ltr" className="mt-3 overflow-x-auto rounded-xl bg-stone-900 p-4 text-xs text-stone-100">
          {`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ…`}
        </pre>
        <p className="mt-3 text-sm leading-loose text-stone-600">ثم أعد بناء الموقع (<code dir="ltr">npm run build</code>) وارفع مجلد <code dir="ltr">out</code>.</p>
      </Card>
    </div>
  );
}
