import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from './env';

export { isSupabaseConfigured };

let adminClient: SupabaseClient | null = null;
let publicClient: SupabaseClient | null = null;

function assertConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
  }
}

/**
 * Dashboard client — keeps the admin session in localStorage and refreshes it automatically.
 * Only /admin imports this (the public pages use `getPublicSupabase`).
 */
export function getSupabase(): SupabaseClient {
  assertConfigured();
  adminClient ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'dr-atef-cms-auth',
    },
  });
  return adminClient;
}

/** Read-only client for visitors: no session, no token refresh timers. */
export function getPublicSupabase(): SupabaseClient {
  assertConfigured();
  publicClient ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return publicClient;
}
