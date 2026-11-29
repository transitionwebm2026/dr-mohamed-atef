import type { PostgrestError } from '@supabase/supabase-js';
import { getSupabase } from './client';
import { BUCKETS, SUPABASE_ANON_KEY, SUPABASE_URL, type BucketName } from './env';
import type { GlobalsRow, RowInput, SectionRow, TableName, Tables } from './types';

/**
 * Typed CRUD + Storage helpers for the /admin dashboard.
 * Every call runs in the browser with the signed-in admin's token; RLS enforces who can write.
 */

// ─── Errors ─────────────────────────────────────────────────────────────────

export class CmsError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'CmsError';
  }
}

/** Arabic, human-readable message for the toasts. */
export function describeError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code = error instanceof CmsError ? error.code : undefined;
  if (code === '42501' || /row-level security|permission denied|not authorized|Unauthorized/i.test(raw)) {
    return 'ليس لديك صلاحية للتعديل. تأكد أن بريدك مضاف في جدول admin_users.';
  }
  if (code === '23505' || /duplicate key/i.test(raw)) return 'هذا الرابط (slug) مستخدم من قبل — اختر رابطًا مختلفًا.';
  if (code === '23514' || /check constraint/i.test(raw)) return 'بعض القيم غير صالحة. راجع الحقول المطلوبة وصيغة الرابط (slug).';
  if (/JWT expired|invalid jwt|session/i.test(raw)) return 'انتهت الجلسة. سجّل الدخول مرة أخرى.';
  if (/Failed to fetch|NetworkError|network/i.test(raw)) return 'تعذر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.';
  if (/Payload too large|maximum allowed size|exceeded/i.test(raw)) return 'حجم الملف أكبر من المسموح به في Supabase.';
  if (/mime type|invalid_mime_type/i.test(raw)) return 'نوع الملف غير مسموح به.';
  return raw || 'حدث خطأ غير متوقع.';
}

function fail(error: PostgrestError | { message: string; code?: string } | null): never {
  throw new CmsError(error?.message ?? 'Unknown error', error?.code);
}

// ─── Table CRUD ─────────────────────────────────────────────────────────────

type OrderSpec = { column: string; ascending?: boolean };

export async function listRows<T extends TableName>(
  table: T,
  options: { order?: OrderSpec[]; eq?: Record<string, string | number | boolean>; select?: string } = {},
): Promise<Tables[T][]> {
  let query = getSupabase().from(table).select(options.select ?? '*');
  for (const [column, value] of Object.entries(options.eq ?? {})) query = query.eq(column, value);
  for (const o of options.order ?? [{ column: 'sort_order' }, { column: 'created_at' }]) {
    query = query.order(o.column, { ascending: o.ascending ?? true });
  }
  const { data, error } = await query;
  if (error) fail(error);
  return (data ?? []) as unknown as Tables[T][];
}

export async function insertRow<T extends TableName>(table: T, values: RowInput<T>): Promise<Tables[T]> {
  const { data, error } = await getSupabase().from(table).insert(values as never).select().single();
  if (error) fail(error);
  return data as Tables[T];
}

export async function insertRows<T extends TableName>(table: T, values: RowInput<T>[]): Promise<number> {
  if (values.length === 0) return 0;
  const { error, count } = await getSupabase().from(table).insert(values as never, { count: 'exact' });
  if (error) fail(error);
  return count ?? values.length;
}

export async function updateRow<T extends TableName>(table: T, id: string | number, patch: RowInput<T>): Promise<Tables[T]> {
  const { data, error } = await getSupabase().from(table).update(patch as never).eq('id', id).select().single();
  if (error) fail(error);
  return data as Tables[T];
}

export async function deleteRow(table: TableName, id: string | number): Promise<void> {
  const { error } = await getSupabase().from(table).delete().eq('id', id);
  if (error) fail(error);
}

/** Persist a new order: sort_order = position in `ids`. */
export async function saveOrder(table: TableName, ids: string[]): Promise<void> {
  const client = getSupabase();
  const results = await Promise.all(ids.map((id, index) => client.from(table).update({ sort_order: index }).eq('id', id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) fail(failed.error);
}

export async function countRows(table: TableName): Promise<number> {
  const { count, error } = await getSupabase().from(table).select('id', { count: 'exact', head: true });
  if (error) fail(error);
  return count ?? 0;
}

// ─── Singletons ─────────────────────────────────────────────────────────────

export async function getGlobals(): Promise<GlobalsRow | null> {
  const { data, error } = await getSupabase().from('site_globals').select('*').eq('id', 1).maybeSingle();
  if (error) fail(error);
  return (data as GlobalsRow | null) ?? null;
}

export async function saveGlobals(patch: Partial<GlobalsRow>): Promise<GlobalsRow> {
  const { data, error } = await getSupabase()
    .from('site_globals')
    .upsert({ ...patch, id: 1 }, { onConflict: 'id' })
    .select()
    .single();
  if (error) fail(error);
  return data as GlobalsRow;
}

export async function listSections(): Promise<SectionRow[]> {
  return listRows('page_sections', { order: [{ column: 'section_key' }] });
}

export async function saveSection(values: RowInput<'page_sections'> & { section_key: string }): Promise<SectionRow> {
  const { id: _id, ...rest } = values;
  const { data, error } = await getSupabase()
    .from('page_sections')
    .upsert(rest, { onConflict: 'section_key' })
    .select()
    .single();
  if (error) fail(error);
  return data as SectionRow;
}

// ─── Auth ───────────────────────────────────────────────────────────────────

/** True when the signed-in user's e-mail is in public.admin_users. */
export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('is_admin');
  if (error) fail(error);
  return data === true;
}

// ─── Storage ────────────────────────────────────────────────────────────────

export type MediaKind = 'image' | 'video';

export const MEDIA_RULES: Record<MediaKind, { bucket: BucketName; types: string[]; maxBytes: number; accept: string; label: string }> = {
  image: {
    bucket: BUCKETS.images,
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 5 * 1024 * 1024,
    accept: 'image/jpeg,image/png,image/webp',
    label: 'JPG أو PNG أو WEBP — حتى 5 ميجابايت',
  },
  video: {
    bucket: BUCKETS.videos,
    types: ['video/mp4', 'video/webm', 'video/quicktime'],
    maxBytes: 50 * 1024 * 1024,
    accept: 'video/mp4,video/webm,video/quicktime',
    label: 'MP4 أو WEBM أو MOV — حتى 50 ميجابايت',
  },
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Validate a picked file. Returns an Arabic error message, or null when it is fine. */
export function validateMedia(file: File, kind: MediaKind): string | null {
  const rule = MEDIA_RULES[kind];
  if (!rule.types.includes(file.type)) {
    return kind === 'image' ? 'نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WEBP.' : 'نوع الفيديو غير مدعوم. استخدم MP4 أو WEBM أو MOV.';
  }
  if (file.size > rule.maxBytes) {
    return `حجم الملف ${formatBytes(file.size)} — الحد الأقصى ${formatBytes(rule.maxBytes)}.`;
  }
  return null;
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

/** `timestamp-random.ext` — never trusts the original (possibly Arabic / spaced) filename. */
export function uniqueFileName(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? '';
  const ext = EXTENSIONS[file.type] ?? (fromName || 'bin');
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now()}-${random}.${ext}`;
}

export function publicUrl(bucket: BucketName, path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

/** Bucket + object path of a file in OUR storage, or null for any other URL (e.g. /images/… shipped with the site). */
export function storageObjectFromUrl(url: string | null | undefined): { bucket: BucketName; path: string } | null {
  if (!url || !SUPABASE_URL) return null;
  const prefix = `${SUPABASE_URL}/storage/v1/object/public/`;
  if (!url.startsWith(prefix)) return null;
  const [bucket, ...rest] = url.slice(prefix.length).split('?')[0]!.split('/');
  if (bucket !== BUCKETS.images && bucket !== BUCKETS.videos) return null;
  const path = rest.map((p) => decodeURIComponent(p)).join('/');
  return path ? { bucket, path } : null;
}

export interface UploadOptions {
  /** Sub-folder inside the bucket, e.g. "heroes" or "thumbnails". */
  folder?: string;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/**
 * Upload a file from the admin's computer straight to Supabase Storage.
 * Uses XHR (instead of fetch) so we can show a real progress bar.
 */
export async function uploadMedia(file: File, kind: MediaKind, options: UploadOptions = {}): Promise<{ url: string; path: string }> {
  const problem = validateMedia(file, kind);
  if (problem) throw new CmsError(problem);

  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new CmsError('JWT expired: session missing');

  const bucket = MEDIA_RULES[kind].bucket;
  const folder = (options.folder ?? '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
  const path = folder ? `${folder}/${uniqueFileName(file)}` : uniqueFileName(file);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', 'max-age=31536000');
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = `Upload failed (${xhr.status})`;
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        message = body.message || body.error || message;
      } catch {
        /* keep the generic message */
      }
      reject(new CmsError(message, xhr.status === 403 ? '42501' : String(xhr.status)));
    };
    xhr.onerror = () => reject(new CmsError('Failed to fetch'));
    xhr.onabort = () => reject(new CmsError('Upload cancelled', 'aborted'));
    options.signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(file);
  });

  options.onProgress?.(1);
  return { url: publicUrl(bucket, path), path };
}

/**
 * Delete files we own from Storage (anything else — e.g. the site's own /images/… — is ignored).
 * Failures are swallowed: a leftover file must never block saving content.
 */
export async function deleteMedia(urls: (string | null | undefined)[]): Promise<void> {
  const byBucket = new Map<BucketName, string[]>();
  for (const url of urls) {
    const obj = storageObjectFromUrl(url);
    if (!obj) continue;
    byBucket.set(obj.bucket, [...(byBucket.get(obj.bucket) ?? []), obj.path]);
  }
  await Promise.all(
    [...byBucket].map(async ([bucket, paths]) => {
      try {
        await getSupabase().storage.from(bucket).remove(paths);
      } catch {
        /* ignore — cleanup is best-effort */
      }
    }),
  );
}
