// Noor – AI Quran companion. Small dependency-free HTTP server: serves the web
// app, the Quran text, tafsir and AI study notes.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listSurahs, getSurah, getAyah } from './lib/quran.js';
import { createTafsirStore, TAFSIRS } from './lib/tafsir.js';
import { createNotesService } from './lib/notes.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, 'public');
const CACHE = process.env.CACHE_DIR || path.join(here, 'data', 'cache');
const PORT = Number(process.env.PORT || 3000);

const tafsirStore = createTafsirStore(CACHE);
const notes = createNotesService({ cacheDir: CACHE, tafsirStore });
const surahList = listSurahs();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    'content-type': typeof body === 'object' && !Buffer.isBuffer(body) ? MIME['.json'] : 'text/plain; charset=utf-8',
    ...headers,
  });
  res.end(data);
}

async function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error('not a file');
    const body = await readFile(file);
    send(res, 200, body, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  } catch {
    send(res, 404, 'Not found');
  }
}

const routes = [
  ['GET', /^\/api\/health$/, () => ({ ok: true, ai: notes.enabled })],
  ['GET', /^\/api\/surahs$/, () => surahList],
  ['GET', /^\/api\/surah\/(\d+)$/, ([n]) => getSurah(Number(n)) ?? httpError(404, 'No such surah')],
  ['GET', /^\/api\/tafsir\/(\d+)\/(\d+)$/, async ([s, a], url) => {
    const ayah = getAyah(Number(s), Number(a)) ?? httpError(404, 'No such ayah');
    const slug = url.searchParams.get('source') || 'ibn-kathir';
    if (!TAFSIRS[slug]) httpError(400, 'Unknown tafsir');
    try {
      return await tafsirStore.get(slug, ayah.surah, ayah.number);
    } catch (err) {
      httpError(502, `Tafsir could not be loaded (${err.message})`);
    }
  }],
  ['GET', /^\/api\/notes\/(\d+)\/(\d+)$/, async ([s, a], url) => {
    const ayah = getAyah(Number(s), Number(a)) ?? httpError(404, 'No such ayah');
    return notes.get(ayah, url.searchParams.get('lang') || 'mix');
  }],
];

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    for (const [method, re, handler] of routes) {
      const m = url.pathname.match(re);
      if (m && req.method === method) {
        try {
          return send(res, 200, await handler(m.slice(1), url));
        } catch (err) {
          if (!err.status) console.error(err);
          return send(res, err.status || 500, { error: err.status ? err.message : 'Something went wrong. Please try again.' });
        }
      }
    }
    return send(res, 404, { error: 'Not found' });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  return serveStatic(req, res, url.pathname);
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => {
    console.log(`Noor is running at http://localhost:${PORT}`);
    console.log(notes.enabled ? 'AI notes: enabled' : 'AI notes: disabled (set ANTHROPIC_API_KEY to enable)');
  });
}
