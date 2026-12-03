// Classical tafsir text, fetched from the Quran.com public API and cached on
// disk. The AI notes are grounded in this text rather than written from memory.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const API = process.env.QURAN_API_BASE || 'https://api.quran.com/api/v4';

// Quran.com resource ids. 169 = Ibn Kathir (Abridged), English.
// 168 = Ma'arif al-Qur'an (Mufti Muhammad Shafi), English.
export const TAFSIRS = {
  'ibn-kathir': { id: Number(process.env.TAFSIR_ID_IBN_KATHIR || 169), name: 'Tafsir Ibn Kathir (Abridged)' },
  'maarif': { id: Number(process.env.TAFSIR_ID_MAARIF || 168), name: "Ma'arif al-Qur'an" },
};

export function htmlToText(html) {
  return String(html || '')
    .replace(/<\s*(br|\/p|\/h\d|\/li|\/div)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}

export function createTafsirStore(cacheDir) {
  const memo = new Map();

  async function get(slug, surah, ayah) {
    const t = TAFSIRS[slug];
    if (!t) throw new Error(`unknown tafsir ${slug}`);
    const key = `${t.id}/${surah}_${ayah}`;
    if (memo.has(key)) return memo.get(key);
    const file = path.join(cacheDir, 'tafsir', `${t.id}`, `${surah}_${ayah}.json`);
    try {
      const cached = JSON.parse(await readFile(file, 'utf8'));
      memo.set(key, cached);
      return cached;
    } catch { /* not cached yet */ }

    const res = await fetch(`${API}/tafsirs/${t.id}/by_ayah/${surah}:${ayah}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`tafsir source returned ${res.status}`);
    const body = await res.json();
    const text = htmlToText(body?.tafsir?.text);
    const result = {
      slug,
      source: body?.tafsir?.resource_name || t.name,
      // Ibn Kathir often comments on a group of ayahs at once.
      coversAyahs: Object.keys(body?.tafsir?.verses || {}),
      text,
    };
    if (text) {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(result));
    }
    memo.set(key, result);
    return result;
  }

  return { get };
}
