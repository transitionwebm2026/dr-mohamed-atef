/**
 * Pull the CMS content into the static build (runs automatically before `next build`).
 *
 *   src/data/cms-snapshot.json  → initial content of every live component (so the exported HTML
 *                                 already contains the latest edits: better SEO, no flash)
 *   src/data/cms-articles.json  → full articles, so each one gets its own pre-rendered page
 *
 * Without Supabase settings (or if Supabase is unreachable) the files are left untouched and the
 * build uses the built-in content. `node scripts/cms-snapshot.mjs --clear` empties both files.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import nextEnv from '@next/env';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshotFile = path.join(root, 'src/data/cms-snapshot.json');
const articlesFile = path.join(root, 'src/data/cms-articles.json');
const log = (msg) => console.log(`[cms-snapshot] ${msg}`);

async function save(bundle, articles) {
  await writeFile(snapshotFile, `${JSON.stringify(bundle)}\n`);
  await writeFile(articlesFile, `${JSON.stringify(articles)}\n`);
}

if (process.argv.includes('--clear')) {
  await save({}, []);
  log('cleared — the build will use the built-in content.');
  process.exit(0);
}

nextEnv.loadEnvConfig(root);
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim();

if (!url || !key) {
  log('Supabase is not configured — keeping the current snapshot (built-in content by default).');
  process.exit(0);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

async function request(pathname, init = {}) {
  const res = await fetch(`${url}${pathname}`, { ...init, headers, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

try {
  const bundle = await request('/rest/v1/rpc/cms_bundle', { method: 'POST', body: '{}' });
  const articles = await request('/rest/v1/articles?select=*&order=published_at.desc');
  const hasContent =
    bundle &&
    (bundle.globals ||
      ['navigation', 'sections', 'services', 'videos', 'articles', 'reviews', 'faqs'].some((k) => Array.isArray(bundle[k]) && bundle[k].length > 0));

  if (!hasContent) {
    await save({}, []);
    log('the CMS is still empty — the build uses the built-in content (import it from /admin).');
  } else {
    await save(bundle, Array.isArray(articles) ? articles : []);
    log(
      `saved ${bundle.sections?.length ?? 0} sections, ${bundle.services?.length ?? 0} services, ${bundle.videos?.length ?? 0} videos, ` +
        `${articles.length} articles, ${bundle.reviews?.length ?? 0} reviews, ${bundle.faqs?.length ?? 0} FAQs.`,
    );
  }
} catch (error) {
  log(`could not reach Supabase (${error.message}) — keeping the previous snapshot.`);
}
