/**
 * Supabase connection settings (inlined at build time — static export, no server runtime).
 * Set them in .env.local (see .env.example). When they are missing the website simply keeps
 * showing its built-in content and /admin explains how to connect.
 */
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');

export const SUPABASE_ANON_KEY = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Storage buckets created by supabase/schema.sql. */
export const BUCKETS = { images: 'images', videos: 'videos' } as const;
export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];
