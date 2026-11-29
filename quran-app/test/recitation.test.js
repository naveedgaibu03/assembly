import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { plain, skeleton, similarity, splitWords } from '../public/js/recitation/arabic.js';
import { align } from '../public/js/recitation/aligner.js';
import { RecitationSession, STATUS } from '../public/js/recitation/session.js';

const require = createRequire(import.meta.url);
const quran = require('quran-json/dist/quran.json');

function wordsOf(surahNo, fromAyah = 1, toAyah = Infinity) {
  const s = quran[surahNo - 1];
  const out = [];
  for (const v of s.verses) {
    if (v.id < fromAyah || v.id > toAyah) continue;
    for (const w of splitWords(v.text)) out.push({ text: w, surah: surahNo, ayah: v.id });
  }
  return out;
}

// What a speech recogniser typically returns: standard spelling, no tashkeel.
const FATIHA_ASR = 'بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين اياك نعبد واياك نستعين اهدنا الصراط المستقيم صراط الذين انعمت عليهم غير المغضوب عليهم ولا الضالين';

test('Uthmani and standard spellings normalise to the same skeleton', () => {
  assert.equal(plain('ٱللَّهِ'), 'الله');
  assert.equal(skeleton('ٱلۡعَٰلَمِينَ'), skeleton('العالمين'));
  assert.equal(skeleton('مَٰلِكِ'), skeleton('مالك'));
  assert.equal(skeleton('صِرَٰطَ'), skeleton('صراط'));
  assert.equal(similarity('ٱلضَّآلِّينَ', 'الضالين'), 1);
  assert.equal(similarity('إِيَّاكَ', 'اياك'), 1);
  assert.ok(similarity('ٱلرَّحِيمِ', 'الكريم') < 0.75);
});

test('every word of Al-Fatiha matches a clean recitation', () => {
  const words = wordsOf(1);
  assert.equal(words.length, 29);
  const s = new RecitationSession(words);
  s.commit(FATIHA_ASR);
  assert.ok(s.finished);
  const sum = s.summary();
  assert.equal(sum.correct, 29, JSON.stringify(sum.issues));
  assert.equal(sum.accuracy, 100);
});

test('a wrong word is flagged as a mistake with what was heard', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('بسم الله الرحمن الكريم الحمد لله رب العالمين');
  assert.equal(s.status[3], STATUS.MISTAKE);
  assert.equal(s.heardFor[3], 'الكريم');
  assert.equal(s.status[4], STATUS.CORRECT);
  assert.equal(s.pos, 8);
});

test('a skipped word is flagged as skipped', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('بسم الله الرحمن الرحيم الحمد لله العالمين الرحمن الرحيم');
  assert.equal(s.status[6], STATUS.SKIPPED); // رب
  assert.equal(s.status[7], STATUS.CORRECT);
});

test('a whole forgotten ayah is detected as skipped', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('بسم الله الرحمن الرحيم الحمد لله رب العالمين');
  // skips ayah 3 and 4, continues at ayah 5
  s.commit('اياك نعبد واياك نستعين');
  const skipped = s.words.map((w, i) => [w.ayah, s.status[i]]).filter(([, st]) => st === STATUS.SKIPPED);
  assert.deepEqual([...new Set(skipped.map(([a]) => a))], [3, 4]);
  assert.equal(s.summary().mistakes, 0);
});

test('repeating a phrase is not counted as a mistake', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('بسم الله الرحمن الرحيم الحمد لله الحمد لله رب العالمين');
  const sum = s.summary();
  assert.equal(sum.mistakes, 0);
  assert.equal(sum.skipped, 0);
  assert.equal(s.pos, 8);
});

test('speech split across many recogniser chunks still aligns', () => {
  const s = new RecitationSession(wordsOf(1));
  const asr = FATIHA_ASR.split(' ');
  for (let i = 0; i < asr.length; i += 3) s.commit(asr.slice(i, i + 3).join(' '));
  assert.equal(s.summary().correct, 29);
});

test('interim preview does not change committed state', () => {
  const s = new RecitationSession(wordsOf(1));
  s.preview('بسم الله الرحمن');
  assert.equal(s.previewPos, 3);
  assert.equal(s.pos, 0);
  assert.equal(s.status[0], STATUS.PENDING);
});

test('getting stuck produces a hint and the word is marked as prompted', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('بسم الله الرحمن الرحيم الحمد لله', 1000);
  assert.equal(s.idleSeconds(6000), 5);
  const i = s.hint(6000);
  assert.equal(i, 6);
  s.commit('رب العالمين', 7000);
  assert.equal(s.status[6], STATUS.HINTED);
  assert.equal(s.status[7], STATUS.CORRECT);
  assert.equal(s.summary().hinted, 1);
});

test('starting from a different ayah than selected relocates the tracker', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('اياك نعبد واياك نستعين اهدنا الصراط');
  // tracker jumped to ayah 5 and followed
  assert.equal(s.words[s.pos - 1].ayah, 6);
  assert.equal(s.summary().mistakes, 0);
});

test('Al-Baqarah 2:1-5 with waqf marks tracks cleanly', () => {
  const words = wordsOf(2, 1, 5);
  const asr = 'الم ذلك الكتاب لا ريب فيه هدى للمتقين الذين يؤمنون بالغيب ويقيمون الصلاة ومما رزقناهم ينفقون والذين يؤمنون بما انزل اليك وما انزل من قبلك وبالاخرة هم يوقنون اولئك على هدى من ربهم واولئك هم المفلحون';
  const s = new RecitationSession(words);
  s.commit(asr);
  const sum = s.summary();
  assert.ok(s.finished, `stopped at ${s.pos}/${words.length}`);
  assert.equal(sum.mistakes, 0, JSON.stringify(sum.issues));
  assert.equal(sum.skipped, 0, JSON.stringify(sum.issues));
});

test('align leaves unrecited words pending (free end)', () => {
  const words = wordsOf(1).map((w) => w.text);
  const r = align(words, 0, ['بسم', 'الله']);
  assert.equal(r.endPos, 2);
  assert.ok(r.ops.every((o) => o.type === 'match'));
});

test("isti'adha and basmala before a surah are not treated as recitation", () => {
  const s = new RecitationSession(wordsOf(27)); // An-Naml contains بسم الله in 27:30
  s.commit('اعوذ بالله من الشيطان');
  s.commit('الرجيم بسم الله الرحمن الرحيم طس تلك ايات القران وكتاب مبين');
  assert.equal(s.words[s.pos - 1].ayah, 1);
  assert.equal(s.summary().issues.length, 0);
  assert.equal(s.events.filter((e) => e.type === 'jump').length, 0);
});

test('basmala of Al-Fatiha is still tracked as ayah 1', () => {
  const s = new RecitationSession(wordsOf(1));
  s.commit('اعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم');
  assert.equal(s.pos, 4);
  assert.equal(s.summary().correct, 4);
});
