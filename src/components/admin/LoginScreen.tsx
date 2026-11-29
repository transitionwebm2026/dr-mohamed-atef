'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react';
import { SetupNotice, useAdminAuth } from './AdminAuth';
import { Button, Field, TextInput } from './ui';

export function LoginScreen() {
  const { status, signIn } = useAdminAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === 'ready') router.replace('/admin/');
  }, [status, router]);

  if (status === 'unconfigured') return <SetupNotice />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('أدخل البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await signIn(email, password);
    setBusy(false);
    if (problem) setError(problem);
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src="/images/doctor/portrait.webp" alt="" className="absolute inset-0 size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <img src="/images/brand/logo-mark.webp" alt="" width={56} height={58} className="mb-6 size-14 object-contain" />
          <p className="text-2xl font-extrabold">لوحة تحكم الموقع</p>
          <p className="mt-2 max-w-sm text-sm leading-loose text-white/70">عدّل كل نص وصورة وفيديو على الموقع بالعربي والإنجليزي — بدون أي كود.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={onSubmit} noValidate className="w-full max-w-sm">
          <span className="mb-6 grid size-12 place-items-center rounded-2xl bg-gold text-ink shadow-card">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold">تسجيل الدخول</h1>
          <p className="mt-2 text-sm text-stone-500">ادخل ببيانات حساب الإدارة.</p>

          <div className="mt-8 grid gap-5">
            <Field label="البريد الإلكتروني" htmlFor="admin-email">
              <TextInput
                id="admin-email"
                type="email"
                dir="ltr"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor@example.com"
              />
            </Field>
            <Field label="كلمة المرور" htmlFor="admin-password">
              <div className="relative">
                <TextInput
                  id="admin-password"
                  type={show ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pe-11"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute end-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-stone-400 hover:text-ink"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            {error ? (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                {error}
              </p>
            ) : null}

            <Button type="submit" size="lg" loading={busy || status === 'loading'} icon={<LogIn />}>
              دخول
            </Button>
          </div>
          <p className="mt-8 text-center text-xs leading-relaxed text-stone-400">
            نسيت كلمة المرور؟ يمكن إعادة تعيينها من Supabase ← Authentication ← Users.
          </p>
        </form>
      </div>
    </div>
  );
}
