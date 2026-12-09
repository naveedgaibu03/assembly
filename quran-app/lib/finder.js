// "Start anywhere": find which ayah someone is reciting from a few heard words,
// searching the whole Quran with the same alignment used for live tracking.
import { createRequire } from 'node:module';
import { splitWords, splitTranscript, similarity, skeleton } from '../public/js/recitation/arabic.js';
import { align, CLOSE_THRESHOLD } from '../public/js/recitation/aligner.js';

const require = createRequire(import.meta.url);
const quran = require('quran-json/dist/quran.json');

let index = null;
function build() {
  const expected = [], refs = [];
  for (const s of quran) {
    for (const v of s.verses) {
      for (const w of splitWords(v.text)) { expected.push(w); refs.push([s.id, v.id]); }
    }
  }
  // Group word positions by first letter of the skeleton to keep the search fast.
  const byLetter = new Map();
  expected.forEach((w, i) => {
    const k = skeleton(w)[0] || '';
    if (!byLetter.has(k)) byLetter.set(k, []);
    byLetter.get(k).push(i);
  });
  index = { expected, refs, byLetter };
  return index;
}

/**
 * @param {string} text recognised words (any normalisation)
 * @returns {null | {surah, ayah, toSurah, toAyah, matched, heard, confidence, alternatives: Array<{surah, ayah}>}}
 */
export function findAyah(text) {
  const { expected, refs, byLetter } = index || build();
  const heard = splitTranscript(text).slice(0, 14);
  if (heard.length < 2) return null;
  const tried = new Set();
  const results = [];
  for (let k = 0; k < Math.min(3, heard.length - 1); k++) {
    const first = skeleton(heard[k])[0] || '';
    for (const p of byLetter.get(first) || []) {
      if (similarity(expected[p], heard[k]) < CLOSE_THRESHOLD) continue;
      const start = Math.max(0, p - k);
      if (tried.has(start)) continue;
      tried.add(start);
      const r = align(expected, start, heard, { lookahead: 4 });
      const hits = r.ops.filter((o) => o.type === 'match' || o.type === 'close');
      if (hits.length < 2) continue;
      results.push({ start: hits[0].e, end: hits.at(-1).e, matched: hits.length, score: r.score });
    }
  }
  if (!results.length) return null;
  results.sort((a, b) => b.score - a.score);
  const best = results[0];
  const need = Math.max(2, Math.ceil(heard.length * 0.6));
  if (best.matched < need) return null;
  const [surah, ayah] = refs[best.start];
  const [toSurah, toAyah] = refs[best.end];
  // Identical passages elsewhere (e.g. 55:13 recurs 31 times) are listed too.
  const alternatives = [];
  for (const r of results.slice(1)) {
    if (r.score < best.score - 1e-9 || alternatives.length >= 5) break;
    const [s, a] = refs[r.start];
    if ((s !== surah || a !== ayah) && !alternatives.some((x) => x.surah === s && x.ayah === a)) alternatives.push({ surah: s, ayah: a });
  }
  return { surah, ayah, toSurah, toAyah, matched: best.matched, heard: heard.length, confidence: +(best.matched / heard.length).toFixed(2), alternatives };
}
