// Free study notes, built without any AI and without a key, from:
//   - Tafsir Ibn Kathir (key points picked from its own sentences),
//   - an Urdu tafsir for the Urdu and mixed notes,
//   - Quran.com word-by-word meanings for the key words,
//   - the ayahs the tafsir itself cites, as "read also".
// Nothing is invented: every line comes from one of these sources.

import { plain } from '../public/js/recitation/arabic.js';

// Common particles and short words that make poor "key words".
const STOP = new Set(['في', 'من', 'الى', 'على', 'عن', 'ان', 'ما', 'لا', 'و', 'ف', 'ثم', 'او', 'قد', 'لم', 'لن', 'هو', 'هي', 'هم', 'انا', 'نحن', 'انت', 'ذلك', 'هذا', 'هذه', 'تلك', 'الذي', 'التي', 'الذين', 'كل', 'اذا', 'اذ', 'يا', 'به', 'له', 'لهم', 'بما', 'مما', 'فيه', 'فيها', 'منه', 'منها', 'عليه', 'عليهم', 'الا', 'ولا', 'وما', 'ومن', 'ان', 'كان', 'كانوا', 'لكم', 'بل', 'لقد', 'ولقد', 'انما', 'لعلهم', 'عليكم', 'اليه']);

export function pickKeyWords(words, max = 4) {
  const scored = words
    .map((w, i) => ({ ...w, i, p: plain(w.arabic) }))
    .filter((w) => w.meaning && w.p.length >= 3 && !STOP.has(w.p));
  // Prefer longer, content-carrying words; keep the ayah's order.
  const top = [...scored].sort((a, b) => b.p.length - a.p.length || a.i - b.i).slice(0, max);
  const named = top.find((w) => /allah|lord|merciful|day|book|believ|prayer|mercy|guid/i.test(w.meaning));
  const ordered = top.sort((a, b) => a.i - b.i);
  if (named) ordered.unshift(...ordered.splice(ordered.indexOf(named), 1)); // most meaningful first
  return ordered.map(({ arabic, transliteration, meaning }) => ({ arabic, transliteration, meaning }));
}

// Paragraph by paragraph (so headings stay separate), then sentence by sentence.
const sentences = (text) => String(text || '')
  .split(/\n+/)
  .flatMap((para) => para.replace(/\s+/g, ' ').split(/(?<=[.!?\u061F\u06D4]["'\u201D\u2019)]?)\s+(?=[A-Z"'\u201C(\u0600-\u06FF])/))
  .map((s) => s.trim())
  .filter((s) => /[.!?\u061F\u06D4]["'\u201D\u2019)]?$/.test(s)); // full sentences only, not headings

// Narration chains and citations are left to the full tafsir; the notes keep
// the explanations.
const NARRATION = /\b(narrated|reported|recorded|collected|chain|Sahih|Musnad|Sunan|Tirmidhi|Bukhari|Muslim|Abu Dawud|An-Nasa'i|Ibn Majah|Ahmad)\b|said:|\bsaid,\s*"/i;
const EXPLAINS = /\b(means?|meaning|i\.e\.|refers?|that is|Allah|He|commands?|teach|warn|remind|reward|punish|mercy|believers?|guidance|worship|obey|should|must)\b/;

export function keyPoints(tafsirText, max = 4) {
  const all = sentences(tafsirText);
  const ok = all.filter((s) => s.length >= 40 && s.length <= 260 && !NARRATION.test(s));
  const best = ok.filter((s) => EXPLAINS.test(s));
  const pool = best.length >= 2 ? best : ok;
  return pool.slice(0, max);
}

export function headingOf(tafsirText) {
  const first = String(tafsirText || '').split('\n').map((l) => l.trim()).find(Boolean) || '';
  return first.length > 3 && first.length <= 80 && !/[.:;]$/.test(first) ? first : '';
}

export function citedAyahs(tafsirText, self, max = 3) {
  const seen = new Set([self]);
  const out = [];
  for (const m of String(tafsirText || '').matchAll(/\(\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*\d{1,3})?\s*\)/g)) {
    const ref = `${Number(m[1])}:${Number(m[2])}`;
    if (Number(m[1]) < 1 || Number(m[1]) > 114 || seen.has(ref)) continue;
    seen.add(ref);
    out.push({ ref, why: 'Cited in the tafsir' });
    if (out.length >= max) break;
  }
  return out;
}

export async function buildFreeNotes(ayah, lang, store) {
  const self = `${ayah.surah}:${ayah.number}`;
  const [tafsir, urdu, wordsEn, wordsUr] = await Promise.all([
    store.get('ibn-kathir', ayah.surah, ayah.number).catch(() => null),
    lang === 'en' ? null : store.urdu(ayah.surah, ayah.number).catch(() => null),
    store.words(ayah.surah, ayah.number, 'en').catch(() => []),
    lang === 'ur' ? store.words(ayah.surah, ayah.number, 'ur').catch(() => []) : [],
  ]);
  const points = keyPoints(tafsir?.text);
  const urduParas = String(urdu?.text || '').split('\n').map((p) => p.trim()).filter((p) => p.length > 20);
  const urduSummary = urduParas.slice(0, 2).join(' ').slice(0, 600);
  const words = pickKeyWords(lang === 'ur' && wordsUr.length ? wordsUr : wordsEn);

  // English: first two points become summary and meaning; Urdu/mixed: the
  // Urdu tafsir is the summary and the English points follow.
  const lead = lang === 'en' || !urduSummary ? points.slice(0, lang === 'en' ? 2 : 1) : [];
  const notes = {
    title: headingOf(tafsir?.text) || `${ayah.surahName} ${self}`,
    summary: lead.length ? lead[0] : urduSummary,
    meaning: lead[1] || '',
    key_words: words,
    context: '',
    lessons: [],
    points: points.slice(lead.length),
    allah_wants: [],
    action_today: '',
    reflection: '',
    reminder: '',
    related_ayahs: citedAyahs(tafsir?.text, self),
    source_note: [
      tafsir?.text ? `Key points are sentences from ${tafsir.source}` : '',
      urduSummary ? `the Urdu explanation is from ${urdu.source}` : '',
      words.length ? 'word meanings are from Quran.com' : '',
    ].filter(Boolean).join('; ') + '.',
  };
  return {
    surah: ayah.surah,
    ayah: ayah.number,
    lang,
    kind: 'free',
    notes,
    tafsir: tafsir?.text ? { source: tafsir.source, coversAyahs: tafsir.coversAyahs } : null,
    generatedAt: new Date().toISOString(),
  };
}
