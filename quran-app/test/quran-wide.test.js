// Whole-Quran regression tests for the recitation tracker.
// Recogniser output is simulated as the plain (undiacritised) spelling.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { splitWords, plain, similarity } from '../public/js/recitation/arabic.js';
import { RecitationSession, STATUS } from '../public/js/recitation/session.js';

const require = createRequire(import.meta.url);
const quran = require('quran-json/dist/quran.json');

const surahWords = (s) => s.verses.flatMap((v) => splitWords(v.text).map((text) => ({ text, surah: s.id, ayah: v.id })));

function recite(words, asr, chunk = 8) {
  const sess = new RecitationSession(words);
  for (let i = 0; i < asr.length; i += chunk) sess.commit(asr.slice(i, i + chunk).join(' '));
  sess.flush();
  return sess;
}

test('a flawless recitation of all 114 surahs raises no false flags', () => {
  let flags = 0;
  for (const s of quran) {
    const words = surahWords(s);
    const sess = recite(words, words.map((w) => plain(w.text)));
    flags += sess.summary().issues.length + (words.length - sess.pos);
  }
  assert.equal(flags, 0);
});

test('injected mistakes and skips across the Quran are caught', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pool = quran.flatMap((s) => surahWords(s).map((w) => plain(w.text)));
  const st = { sub: 0, subOk: 0, del: 0, delOk: 0, falseFlags: 0, words: 0 };
  for (const s of quran) {
    const words = surahWords(s);
    const truth = new Map();
    const asr = [];
    words.forEach((w, i) => {
      const r = rnd();
      if (r < 0.03) {
        let x;
        do { x = pool[Math.floor(rnd() * pool.length)]; } while (similarity(w.text, x) > 0.6);
        asr.push(x); truth.set(i, 'sub');
      } else if (r < 0.06 && i < words.length - 1) truth.set(i, 'del');
      else asr.push(plain(w.text));
    });
    const sess = recite(words, asr);
    st.words += words.length;
    words.forEach((_, i) => {
      const t = truth.get(i), got = sess.status[i];
      if (t === 'sub') { st.sub++; if (got === STATUS.MISTAKE) st.subOk++; }
      else if (t === 'del') { st.del++; if (got === STATUS.SKIPPED) st.delOk++; }
      else if (got !== STATUS.CORRECT) st.falseFlags++;
    });
  }
  const subRecall = st.subOk / st.sub, delRecall = st.delOk / st.del, fpr = st.falseFlags / st.words;
  console.log(`wrong-word recall ${(subRecall * 100).toFixed(1)}%, skip recall ${(delRecall * 100).toFixed(1)}%, false-flag rate ${(fpr * 100).toFixed(3)}%`);
  assert.ok(subRecall >= 0.93, `wrong-word recall ${subRecall}`);
  assert.ok(delRecall >= 0.93, `skip recall ${delRecall}`);
  assert.ok(fpr <= 0.001, `false flag rate ${fpr}`);
});
