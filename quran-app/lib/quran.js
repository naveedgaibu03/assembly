// Quran text and translations, loaded once from the `quran-json` package
// (Uthmani text from The Noble Qur'an Encyclopedia, CC BY-SA 4.0).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const en = require('quran-json/dist/quran_en.json');
const ur = require('quran-json/dist/quran_ur.json');
const tr = require('quran-json/dist/quran_transliteration.json');

export const SURAH_COUNT = 114;

// Global ayah number (1..6236) of the first ayah of each surah, for audio URLs.
const firstGlobal = [];
{
  let n = 1;
  for (const s of en) { firstGlobal.push(n); n += s.total_verses; }
}

export function listSurahs() {
  return en.map((s, i) => ({
    number: s.id,
    name: s.name,
    transliteration: s.transliteration,
    translation: s.translation,
    translationUr: ur[i].translation,
    type: s.type,
    verses: s.total_verses,
  }));
}

export function getSurah(n) {
  if (!Number.isInteger(n) || n < 1 || n > SURAH_COUNT) return null;
  const s = en[n - 1];
  const u = ur[n - 1];
  const t = tr[n - 1];
  return {
    number: s.id,
    name: s.name,
    transliteration: s.transliteration,
    translation: s.translation,
    type: s.type,
    verses: s.verses.map((v, i) => ({
      number: v.id,
      global: firstGlobal[n - 1] + i,
      text: v.text,
      en: v.translation,
      ur: u.verses[i].translation,
      transliteration: t.verses[i].transliteration,
    })),
  };
}

export function getAyah(surah, ayah) {
  const s = getSurah(surah);
  if (!s) return null;
  const v = s.verses[ayah - 1];
  if (!v) return null;
  return { surah: s.number, surahName: s.transliteration, surahArabic: s.name, ...v };
}
