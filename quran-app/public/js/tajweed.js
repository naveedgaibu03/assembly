// Tajweed rules, worked out from the Uthmani text itself (Hafs 'an 'Asim).
//
// The mushaf text already carries most of what a reader needs: a noon with
// sukun is pronounced clearly, a bare noon is hidden or merged, open tanween
// marks ikhfa/idgham, a small meem marks iqlab, the maddah sign marks a long
// madd. This module reads those signs, plus the letter that follows, and
// labels each letter with the rule to apply when reading the ayah continuously
// and stopping at its end.
//
// Text conventions (Tanzil Uthmani, as shipped by quran-json):
//   U+06E1 sukun · U+0652 a letter that is never pronounced · U+0653 maddah
//   U+064B-064D tanween (clear) · U+0657 U+065E U+0656 open tanween (hidden)
//   U+06E2 / U+06ED small meem (iqlab) · U+0670 dagger alef
//   U+06E5 / U+06E6 small waw / ya (silah)

import { plain } from './recitation/arabic.js';

const FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SHADDA = '\u0651';
const SUKUN = '\u06E1', SILENT = '\u0652', MADDAH = '\u0653', DAGGER = '\u0670';
const HAMZA_ABOVE = '\u0654', HAMZA_BELOW = '\u0655';
const TANWEEN = /[\u064B-\u064D\u0656\u0657\u065E]/;
const VOWEL = /[\u064B-\u0650\u0656\u0657\u065E]/;
const MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/;

const HAMZAS = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ', 'آ']);
const THROAT = new Set(['ه', 'ع', 'ح', 'غ', 'خ']);           // with hamza: izhar letters
const IDGHAM_GHUNNAH = new Set(['ي', 'ن', 'م', 'و']);
const IDGHAM_PLAIN = new Set(['ل', 'ر']);
const IKHFA = new Set([...'تثجدذزسشصضطظفقك']);
const QALQALAH = new Set([...'قطبجد']);
const MADD_LETTERS = new Set(['ا', 'و', 'ي', 'ى']);
const LETTER = /[ء-يٱ\u0640]/;

/** What each rule means, how to do it, and how long to hold it. */
export const RULES = {
  'madd-6': {
    name: 'Madd lazim', arabic: 'مد لازم', counts: '6',
    how: 'Necessary madd: stretch for 6 counts (harakat), about the time of 3 alifs. The madd letter is followed by a shadda or sukun, or it is one of the opening letters of a surah.',
  },
  'madd-5': {
    name: 'Madd muttasil', arabic: 'مد متصل', counts: '4–5',
    how: 'Joined madd: the madd letter and a hamza are in the same word. Obligatory: stretch for 4 or 5 counts (6 is allowed when stopping on it).',
  },
  'madd-4': {
    name: 'Madd munfasil', arabic: 'مد منفصل', counts: '4–5',
    how: 'Separated madd: the word ends in a madd letter and the next word starts with a hamza. Stretch for 4 or 5 counts (Hafs, by way of ash-Shatibiyyah); keep the same length every time.',
  },
  'madd-2': {
    name: "Madd 'arid lis-sukun", arabic: 'مد عارض للسكون', counts: '2, 4 or 6',
    how: 'You stop on this word, so its last letter becomes silent after a madd letter. Stretch for 2, 4 or 6 counts. Pick one length and keep it for the whole recitation.',
  },
  'madd-leen': {
    name: 'Madd leen', arabic: 'مد اللين', counts: '2, 4 or 6',
    how: 'A waw or ya with sukun after a fatha, at the place where you stop. A soft stretch of 2, 4 or 6 counts.',
  },
  ghunnah: {
    name: 'Ghunnah', arabic: 'غنة', counts: '2',
    how: 'Noon or meem with shadda: hold the nasal sound through the nose for 2 counts.',
  },
  ikhfa: {
    name: 'Ikhfa', arabic: 'إخفاء', counts: '2',
    how: 'Noon sakinah or tanween before one of the 15 ikhfa letters: hide the noon. Do not press the tongue to the gums; keep a nasal sound for 2 counts while moving towards the next letter.',
  },
  'ikhfa-shafawi': {
    name: 'Ikhfa shafawi', arabic: 'إخفاء شفوي', counts: '2',
    how: 'Meem sakinah before ب: close the lips lightly (do not press them) and hold the ghunnah for 2 counts.',
  },
  iqlab: {
    name: 'Iqlab', arabic: 'إقلاب', counts: '2',
    how: 'Noon sakinah or tanween before ب (marked with a small meem): turn the noon into a meem, with lips lightly closed and a ghunnah of 2 counts.',
  },
  'idgham-ghunnah': {
    name: 'Idgham with ghunnah', arabic: 'إدغام بغنة', counts: '2',
    how: 'Noon sakinah or tanween before ي ن م و (in the next word): merge the noon into that letter and keep the ghunnah for 2 counts.',
  },
  'idgham-shafawi': {
    name: 'Idgham shafawi', arabic: 'إدغام شفوي', counts: '2',
    how: 'Meem sakinah followed by another meem: merge them into one meem with shadda and hold the ghunnah for 2 counts.',
  },
  idgham: {
    name: 'Idgham without ghunnah', arabic: 'إدغام بلا غنة', counts: '–',
    how: 'This letter is merged completely into the next one (which carries a shadda). Do not pronounce it on its own, and no nasal sound.',
  },
  qalqalah: {
    name: 'Qalqalah', arabic: 'قلقلة', counts: '–',
    how: 'One of ق ط ب ج د with sukun: give a slight echo, a small bounce, as the letter is released. Stronger (kubra) when you stop on it at the end of an ayah.',
  },
  silent: {
    name: 'Not pronounced', arabic: 'لا يُلفظ', counts: '–',
    how: 'This letter is written but not read here: a hamzat al-wasl in the middle of reading, the lam of al- before a sun letter, or a letter marked as silent.',
  },
};

/** The order the legend lists them in. */
export const LEGEND = ['madd-6', 'madd-5', 'madd-4', 'madd-2', 'ghunnah', 'ikhfa', 'iqlab', 'idgham-ghunnah', 'idgham', 'qalqalah', 'silent'];
// Rules shown under another legend entry.
export const LEGEND_GROUP = { 'madd-leen': 'madd-2', 'ikhfa-shafawi': 'ikhfa', 'idgham-shafawi': 'idgham-ghunnah' };

// ---------------------------------------------------------------- parsing

function clusters(text) {
  const out = [];
  let word = 0;
  let pendingSpace = false;
  for (const ch of text) {
    if (/\s/.test(ch)) { pendingSpace = true; continue; }
    if (pendingSpace && out.length) word++;
    pendingSpace = false;
    if (MARK.test(ch) && out.length && out[out.length - 1].word === word) {
      out[out.length - 1].marks += ch;
    } else {
      out.push({ ch, marks: '', word });
    }
  }
  for (const c of out) {
    const m = c.marks;
    c.letter = LETTER.test(c.ch);
    c.shadda = m.includes(SHADDA);
    c.sukun = m.includes(SUKUN);
    c.silent = m.includes(SILENT) || m.includes('\u06DF');
    c.tanween = TANWEEN.test(m);
    c.vowel = VOWEL.test(m);
    c.maddah = m.includes(MADDAH);
    c.dagger = m.includes(DAGGER);
    c.hamza = HAMZAS.has(c.ch) || m.includes(HAMZA_ABOVE) || m.includes(HAMZA_BELOW);
    c.bare = c.letter && !c.vowel && !c.shadda && !c.sukun && !c.silent && !c.dagger && !c.maddah;
  }
  return out;
}

// Letters that are written but carry no sound of their own, so the rule
// looks past them to the next pronounced letter.
const passOver = (c, prev) => c.silent
  || (c.bare && (c.ch === 'ا' || c.ch === 'ى') && prev && (prev.tanween || prev.ch === 'ا' || prev.ch === 'ى'))
  || !c.letter;

function nextSounded(cs, i) {
  for (let j = i + 1; j < cs.length; j++) {
    if (passOver(cs[j], cs[j - 1])) continue;
    return j;
  }
  return -1;
}

const isMaddLetterAfter = (c, prev) => {
  if (!c.bare || !prev) return false;
  if (c.ch === 'ا' || c.ch === 'ى') return prev.marks.includes(FATHA) && !prev.tanween;
  if (c.ch === 'و') return prev.marks.includes(DAMMA);
  if (c.ch === 'ي') return prev.marks.includes(KASRA);
  return false;
};

function lastSounded(cs) {
  for (let j = cs.length - 1; j >= 0; j--) if (cs[j].letter && !cs[j].silent && cs[j].ch !== '\u0640') return j;
  return -1;
}

// ---------------------------------------------------------------- rules

/**
 * Label the letters of one ayah.
 * Returns the ayah split into words (as `splitWords` splits it); each word is
 * a list of segments `{ text, rule }` where `rule` is a key of RULES or null.
 */
export function tajweedAyah(text) {
  const cs = clusters(text);
  const rule = new Array(cs.length).fill(null);
  const set = (i, r) => { if (i >= 0 && i < cs.length && !rule[i]) rule[i] = r; };
  const end = lastSounded(cs);
  const firstWord = cs.length ? cs[0].word : 0;

  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!c.letter) continue;
    const prev = cs[i - 1]?.word === c.word ? cs[i - 1] : null;

    // ---- madd with the maddah sign
    if (c.maddah) {
      // A hamza with the maddah is the hamza+alef of ٱلۡأٓخِرَةِ (madd badal, 2 counts).
      if (c.hamza && !c.dagger) continue;
      const isCarrier = MADD_LETTERS.has(c.ch) || c.ch === '\u0640' || c.dagger || /[ۥۦ]/.test(c.marks);
      if (!isCarrier) { set(i, 'madd-6'); continue; } // opening letters: الٓمٓ
      const n = cs[i + 1];
      const sameWord = n && n.word === c.word;
      let r;
      if (sameWord && n.hamza) r = 'madd-5';
      else if (sameWord && (n.shadda || n.sukun)) r = 'madd-6';
      else if (!sameWord && n && n.hamza) r = 'madd-4';
      else if (sameWord) r = 'madd-6';
      else r = 'madd-4'; // silah kubra and stops share the 4–5 length
      set(i, r);
      if (MADD_LETTERS.has(c.ch) && !c.dagger && prev) set(i - 1, r);
      continue;
    }

    // ---- silent letters
    if (c.silent) { set(i, 'silent'); continue; }
    if (c.ch === 'ٱ' && c.word !== firstWord) { set(i, 'silent'); continue; }
    if (c.ch === 'ل' && c.marks === '' && cs[i + 1]?.word === c.word && cs[i + 1].shadda
        && cs.slice(Math.max(0, i - 3), i).some((p) => p.ch === 'ٱ' && p.word === c.word)) {
      set(i, 'silent'); continue; // lam shamsiyyah
    }

    // ---- ghunnah on a doubled noon / meem
    if ((c.ch === 'ن' || c.ch === 'م') && c.shadda) set(i, 'ghunnah');

    // ---- noon sakinah and tanween
    const noonSakin = c.ch === 'ن' && (c.sukun || c.bare);
    if ((noonSakin || c.tanween) && i !== end) {
      const j = nextSounded(cs, i);
      const n = cs[j];
      if (n && n.ch !== 'ٱ') {
        if (n.hamza || THROAT.has(n.ch)) { /* izhar: read clearly */ }
        else if (n.ch === 'ب') set(i, 'iqlab');
        else if (IDGHAM_PLAIN.has(n.ch)) set(i, 'idgham');
        else if (IDGHAM_GHUNNAH.has(n.ch)) { if (n.word !== c.word) set(i, 'idgham-ghunnah'); }
        else if (IKHFA.has(n.ch)) set(i, 'ikhfa');
      }
      if (rule[i]) continue;
    }

    // ---- meem sakinah
    if (c.ch === 'م' && (c.sukun || c.bare) && i !== end) {
      const j = nextSounded(cs, i);
      const n = cs[j];
      if (n?.ch === 'ب') { set(i, 'ikhfa-shafawi'); continue; }
      if (n?.ch === 'م') { set(i, 'idgham-shafawi'); continue; }
    }

    // ---- a bare consonant merged into a doubled one: قَد تَّبَيَّنَ, بَل رَّفَعَهُ
    if (c.bare && !MADD_LETTERS.has(c.ch) && c.ch !== '\u0640' && c.ch !== 'ن' && c.ch !== 'م' && c.ch !== 'ٱ' && i !== end) {
      const n = cs[i + 1];
      if (n && n.letter && n.shadda && !isMaddLetterAfter(c, prev)) { set(i, 'idgham'); continue; }
    }

    // ---- qalqalah
    if (QALQALAH.has(c.ch) && (c.sukun || i === end)) set(i, 'qalqalah');
  }

  // ---- stopping at the end of the ayah: madd 'arid / leen
  if (end > 1) {
    const m = cs[end - 1];
    const before = cs[end - 2];
    if (m.word === cs[end].word && !rule[end - 1]) {
      if (isMaddLetterAfter(m, before) && m.word === before.word) { set(end - 1, 'madd-2'); set(end - 2, 'madd-2'); }
      else if (m.dagger && !m.maddah) set(end - 1, 'madd-2');
      else if ((m.ch === 'و' || m.ch === 'ي') && m.sukun && before.marks.includes(FATHA)) { set(end - 1, 'madd-leen'); set(end - 2, 'madd-leen'); }
    }
  }

  // ---- group into words and runs of the same rule
  const words = [];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    let w = words[words.length - 1];
    if (!w || w.index !== c.word) words.push(w = { index: c.word, segs: [] });
    const text = c.ch + c.marks;
    const last = w.segs[w.segs.length - 1];
    if (last && last.rule === rule[i]) last.text += text;
    else w.segs.push({ text, rule: rule[i] });
  }
  return words
    .map((w) => ({ text: w.segs.map((s) => s.text).join(''), segs: w.segs }))
    .filter((w) => plain(w.text).length > 0);
}
