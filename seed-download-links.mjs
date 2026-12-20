#!/usr/bin/env node
/*
 * Generate idempotent bulk SQL for the site's Cloudflare D1 `links` table.
 * Run with: node seed-download-links.mjs --out-dir /tmp/download-link-seed
 * Execute each generated seed-N.sql in the Cloudflare D1 console for
 * `tools-library-links`. Use --with-clickmate-test only for a test download.
 * Target URLs are allowlisted to this repository's book releases and the
 * site's own books/templates files; rerunning skips URLs already in D1.
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import { tmpdir } from 'node:os';

const SITE = 'https://tools-library.pages.dev';
const CODE_ALPHABET = '23456789abcdefghijkmnpqrstuvwxyz';
const CODE_LENGTH = 7;
const BATCH_SIZE = 250;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = HERE;
const args = process.argv.slice(2);
const withClickMateTest = args.includes('--with-clickmate-test');
const outArg = args.findIndex((arg) => arg === '--out-dir');
const OUT_DIR = outArg >= 0 && args[outArg + 1]
  ? path.resolve(args[outArg + 1])
  : path.join(tmpdir(), 'mwafak-download-link-seed');

function decodeHtml(value) {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x2f;/gi, '/');
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await htmlFiles(file));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) found.push(file);
  }
  return found;
}

function pageUrlFor(file) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const route = rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
  return new URL(route, `${SITE}/`).href;
}

function allowedDownload(url) {
  if (url.username || url.password || url.search || url.hash) return false;
  const ext = path.posix.extname(url.pathname).toLowerCase();
  if (url.hostname === 'github.com') {
    return url.pathname.startsWith('/mwafak20100-max/mwafak20100-max.github.io/releases/download/library-pdfs/')
      && ext === '.pdf';
  }
  if (url.hostname === 'tools-library.pages.dev') {
    return /^\/(?:books|templates)\/files\/[a-z0-9._-]+\.(?:pdf|docx|xlsx)$/i.test(url.pathname);
  }
  return false;
}

function randomCode(used) {
  for (;;) {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    if (!used.has(code)) {
      used.add(code);
      return code;
    }
  }
}

function sqlString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

const pages = [
  ...(await htmlFiles(path.join(ROOT, 'books'))),
  ...(await htmlFiles(path.join(ROOT, 'templates')))
].sort();
const occurrences = [];
for (const file of pages) {
  const html = await readFile(file, 'utf8');
  const base = pageUrlFor(file);
  for (const match of html.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/gi)) {
    const raw = decodeHtml(match[2]);
    let url;
    try { url = new URL(raw, base); } catch { continue; }
    if (allowedDownload(url)) occurrences.push({ file, url: url.href });
  }
}

const targetUrls = new Set(occurrences.map((item) => item.url));
if (withClickMateTest) {
  const clickMateUrl = new URL('/clickmate/ClickMate.exe', `${SITE}/`);
  targetUrls.add(clickMateUrl.href);
}
if (!targetUrls.size) throw new Error('No approved download URLs found.');

await mkdir(OUT_DIR, { recursive: true });
const usedCodes = new Set();
const createdAt = new Date().toISOString();
const targets = [...targetUrls].sort();
const rows = targets.map((url) => ({ code: randomCode(usedCodes), url }));
const batches = [];
for (let offset = 0; offset < rows.length; offset += BATCH_SIZE) {
  const group = rows.slice(offset, offset + BATCH_SIZE);
  const values = group.map(({ code, url }) =>
    `(${sqlString(code)}, ${sqlString(url)}, ${sqlString(createdAt)}, 0, NULL)`
  );
  batches.push(
    `WITH pending(code, url, created_at, clicks, last_click_at) AS (\n` +
    `VALUES\n${values.join(',\n')}\n)\n` +
    `INSERT OR IGNORE INTO links (code, url, created_at, clicks, last_click_at)\n` +
    `SELECT p.code, p.url, p.created_at, p.clicks, p.last_click_at FROM pending AS p\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM links WHERE links.url = p.url);\n`
  );
}
for (let i = 0; i < batches.length; i++) {
  const name = `seed-${String(i + 1).padStart(3, '0')}.sql`;
  await writeFile(path.join(OUT_DIR, name), batches[i] + '\n', 'utf8');
}
await writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({
  generated_at: createdAt,
  book_and_template_button_instances: occurrences.length,
  unique_book_and_template_targets: new Set(occurrences.map((item) => item.url)).size,
  clickmate_exe_test_included: withClickMateTest,
  targets: rows
}, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  book_and_template_button_instances: occurrences.length,
  unique_book_and_template_targets: new Set(occurrences.map((item) => item.url)).size,
  clickmate_exe_test_included: withClickMateTest,
  total_unique_rows_including_test: rows.length,
  batch_count: batches.length,
  batch_size: BATCH_SIZE,
  max_batch_chars: Math.max(...batches.map((batch) => batch.length)),
  output_dir: OUT_DIR
}, null, 2));
