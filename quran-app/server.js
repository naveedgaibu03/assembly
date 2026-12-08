// Noor – AI Quran companion. Small dependency-free HTTP server: serves the web
// app, the Quran text, tafsir and AI study notes.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { listSurahs, getSurah, getAyah } from './lib/quran.js';
import { createTafsirStore, TAFSIRS } from './lib/tafsir.js';
import { createNotesService } from './lib/notes.js';
import { publicList, orderedSources, sourceUrl, markWorking } from './lib/reciters.js';
import { createAsr } from './lib/asr.js';
import { findAyah } from './lib/finder.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, 'public');
const CACHE = process.env.CACHE_DIR || path.join(here, 'data', 'cache');
const PORT = Number(process.env.PORT || 3000);

const tafsirStore = createTafsirStore(CACHE);
const notes = createNotesService({ cacheDir: CACHE, tafsirStore });
const asr = createAsr({ dataDir: process.env.DATA_DIR || path.join(here, 'data') });

// Request bodies: raw audio for recognition, small JSON otherwise.
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const surahList = listSurahs();

// Recitation audio is relayed through this server so the browser treats it as
// same-origin and lets the maqam detector analyse it. Only known reciters and
// real ayahs are accepted, so the relay cannot be pointed anywhere else. Each
// reciter has several candidate sources; the first that answers is used.
async function proxyAudio(req, res, reciter, s, a) {
  const ayah = getAyah(Number(s), Number(a));
  const sources = orderedSources(reciter);
  if (!ayah || !sources.length) return send(res, 404, 'Not found');
  const headers = {};
  if (req.headers.range && /^bytes=\d*-\d*$/.test(req.headers.range)) headers.range = req.headers.range;
  let upstream = null, lastError = 'not found';
  for (const src of sources) {
    try {
      const r = await fetch(sourceUrl(src, ayah.surah, ayah.number, ayah.global), { headers, signal: AbortSignal.timeout(15000) });
      if (r.ok && r.body) { upstream = r; markWorking(reciter, src); break; }
      lastError = `HTTP ${r.status}`;
      r.body?.cancel().catch(() => {});
    } catch (err) {
      lastError = err.message;
    }
  }
  if (!upstream) return send(res, 502, `Audio could not be loaded (${lastError})`);
  const out = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=604800' };
  for (const h of ['content-length', 'content-range']) {
    const v = upstream.headers.get(h);
    if (v) out[h] = v;
  }
  res.writeHead(upstream.status, out);
  if (req.method === 'HEAD') { upstream.body.cancel().catch(() => {}); return res.end(); }
  const body = Readable.fromWeb(upstream.body);
  body.on('error', () => res.destroy());
  res.on('close', () => body.destroy());
  body.pipe(res);
}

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
  ['GET', /^\/api\/health$/, async () => ({ ok: true, ai: true, notesEngine: (await notes.engine()).name })],
  ['GET', /^\/api\/surahs$/, () => surahList],
  ['GET', /^\/api\/reciters$/, () => publicList()],
  ['GET', /^\/api\/asr\/status$/, () => asr.status()],
  ['POST', /^\/api\/asr\/download$/, () => asr.download()],
  ['POST', /^\/api\/asr\/remove$/, () => asr.remove()],
  // 16 kHz mono float32 PCM, little-endian, up to 30 seconds.
  ['POST', /^\/api\/asr\/transcribe$/, async (m, url, req) => {
    const buf = await readBody(req, 16000 * 4 * 30);
    if (buf.length < 16000 * 4 * 0.2 || buf.length % 4) httpError(400, 'Send 16 kHz float32 audio, at least 0.2 s long');
    const pcm = new Float32Array(buf.length / 4);
    for (let i = 0; i < pcm.length; i++) pcm[i] = buf.readFloatLE(i * 4);
    return asr.transcribe(pcm);
  }],
  ['POST', /^\/api\/locate$/, async (m, url, req) => {
    let text = '';
    try { text = String(JSON.parse(await readBody(req, 8192)).text || ''); } catch { httpError(400, 'Send {"text": "..."}'); }
    return findAyah(text) ?? { surah: 0 };
  }],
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
    return notes.get(ayah, url.searchParams.get('lang') || 'mix', { prefer: url.searchParams.get('engine') });
  }],
];

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const audioMatch = url.pathname.match(/^\/api\/audio\/([a-z.-]+)\/(\d+)\/(\d+)\.mp3$/);
  if (audioMatch && (req.method === 'GET' || req.method === 'HEAD')) return proxyAudio(req, res, audioMatch[1], audioMatch[2], audioMatch[3]);
  if (url.pathname.startsWith('/api/')) {
    if (req.method === 'POST' && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
      return send(res, 403, { error: 'Cross-site requests are not allowed' });
    }
    for (const [method, re, handler] of routes) {
      const m = url.pathname.match(re);
      if (m && req.method === method) {
        try {
          return send(res, 200, await handler(m.slice(1), url, req));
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
    asr.status().then((st) => console.log(st.installed ? (st.runtime ? 'Quran speech model: installed' : 'Quran speech model: downloaded, but run "npm install" to add the speech runtime') : 'Quran speech model: not downloaded yet (download it in the app: Settings)'));
    notes.engine().then((e) => console.log(`Notes: ${e.label}`));
  });
}
