// Arabic text normalisation and word similarity for recitation matching.
//
// Speech recognisers return Arabic in standard (imla'i) spelling with no
// diacritics, while the mushaf text is Uthmani script with full tashkeel and
// Quranic annotation marks. To compare them we reduce both sides to:
//   1. a "plain" form  – letters only, hamza/alef/ya/ta-marbuta variants unified
//   2. a "skeleton"    – the plain form with medial long vowels removed, which
//      absorbs Uthmani vs. standard spelling differences such as
//      ٱلۡعَٰلَمِينَ (العلمين) vs. العالمين, or صِرَٰطَ (صرط) vs. صراط.

// Tashkeel, Quranic annotation marks, small high letters, tatweel.
const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ࣓-ࣿ]/g;

const LETTER_MAP = {
  'ٱ': 'ا', // ٱ alef wasla -> ا
  'أ': 'ا', // أ
  'إ': 'ا', // إ
  'آ': 'ا', // آ
  'ٲ': 'ا',
  'ٳ': 'ا',
  'ى': 'ي', // ى alef maqsura -> ي
  'ی': 'ي', // Persian ye
  'ئ': 'ي', // ئ
  'ؤ': 'و', // ؤ
  'ة': 'ه', // ة ta marbuta -> ه
  'ہ': 'ه',
  'ک': 'ك', // Persian kaf
};

const NON_LETTERS = /[^ء-ي]/g;

/** Letters only, with spelling variants unified. */
export function plain(word) {
  if (!word) return '';
  let s = word.normalize('NFC').replace(DIACRITICS, '');
  s = s.replace(/[ٱأإآٲٳىیئؤةہک]/g, (c) => LETTER_MAP[c]);
  s = s.replace(/ء/g, ''); // stand-alone hamza is often dropped by recognisers
  return s.replace(NON_LETTERS, '');
}

/** Plain form with medial/final long vowels (ا و ي) removed; first letter kept. */
export function skeleton(word) {
  const p = plain(word);
  if (p.length <= 2) return p;
  return p[0] + p.slice(1).replace(/[اوي]/g, '');
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Similarity between a mushaf word and a recognised word, 0..1.
 * 1 means the same word (allowing for Uthmani spelling); ~0.7+ is a close
 * variant (likely a slip or recogniser noise); low values are a different word.
 */
export function similarity(expected, heard) {
  const pe = plain(expected);
  const ph = plain(heard);
  if (!pe || !ph) return 0;
  if (pe === ph) return 1;
  const se = skeleton(expected);
  const sh = skeleton(heard);
  if (se === sh) return 1;
  // Recognisers sometimes glue or split the conjunction و / ف / ب / ل prefix.
  const stripPrefix = (s) => s.replace(/^[وف]/, '');
  if (stripPrefix(se) === stripPrefix(sh) && Math.abs(se.length - sh.length) <= 1) return 0.85;
  const d = levenshtein(se, sh);
  return Math.max(0, 1 - d / Math.max(se.length, sh.length));
}

/** Split an Uthmani verse into display words (keeps original text). */
export function splitWords(text) {
  return text
    .split(/\s+/)
    .map((w) => w.trim())
    // pause/sajda marks that stand alone (ۚ ۖ ۗ ۛ ۩ etc.) are not words
    .filter((w) => w && plain(w).length > 0);
}

/** Split a recogniser transcript into words. */
export function splitTranscript(text) {
  return (text || '').split(/\s+/).filter((w) => plain(w).length > 0);
}
