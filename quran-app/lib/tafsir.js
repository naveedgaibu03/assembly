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

  async function cachedJson(file, url, transform) {
    if (memo.has(file)) return memo.get(file);
    try {
      const cached = JSON.parse(await readFile(file, 'utf8'));
      memo.set(file, cached);
      return cached;
    } catch { /* not cached yet */ }
    const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Quran.com returned ${res.status}`);
    const result = transform(await res.json());
    if (result) {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(result));
    }
    memo.set(file, result);
    return result;
  }

  // Any Quran.com tafsir by resource id.
  function byId(id, name, surah, ayah, slug = String(id)) {
    const file = path.join(cacheDir, 'tafsir', `${id}`, `${surah}_${ayah}.json`);
    return cachedJson(file, `${API}/tafsirs/${id}/by_ayah/${surah}:${ayah}`, (body) => {
      const text = htmlToText(body?.tafsir?.text);
      return {
        slug,
        source: body?.tafsir?.resource_name || name,
        // Ibn Kathir often comments on a group of ayahs at once.
        coversAyahs: Object.keys(body?.tafsir?.verses || {}),
        text,
      };
    });
  }

  async function get(slug, surah, ayah) {
    const t = TAFSIRS[slug];
    if (!t) throw new Error(`unknown tafsir ${slug}`);
    return byId(t.id, t.name, surah, ayah, slug);
  }

  // An Urdu tafsir, found from Quran.com's list of resources (Ibn Kathir preferred).
  let urduPick = null;
  async function urdu(surah, ayah) {
    if (!urduPick) {
      urduPick = cachedJson(path.join(cacheDir, 'tafsir', 'resources.json'), `${API}/resources/tafsirs`, (b) => b).then((b) => {
        const list = (b?.tafsirs || []).filter((t) => /urdu/i.test(t.language_name || ''));
        const pref = list.find((t) => /kathir/i.test(`${t.name} ${t.slug}`)) || list.find((t) => /bayan|tafheem|maarif|usmani/i.test(`${t.name} ${t.slug}`)) || list[0];
        if (!pref) throw new Error('no Urdu tafsir listed');
        return pref;
      }).catch((err) => { urduPick = null; throw err; });
    }
    const t = await urduPick;
    return byId(t.id, t.translated_name?.name || t.name, surah, ayah, 'urdu');
  }

  // Word-by-word meanings (lang: en or ur).
  function words(surah, ayah, lang = 'en') {
    const file = path.join(cacheDir, 'words', lang, `${surah}_${ayah}.json`);
    const url = `${API}/verses/by_key/${surah}:${ayah}?words=true&language=${lang}&word_fields=text_uthmani`;
    return cachedJson(file, url, (b) => (b?.verse?.words || [])
      .filter((w) => w.char_type_name === 'word')
      .map((w) => ({ arabic: w.text_uthmani || w.text, meaning: w.translation?.text || '', transliteration: w.transliteration?.text || '' })));
  }

  return { get, byId, urdu, words };
}
