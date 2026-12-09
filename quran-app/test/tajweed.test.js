import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { tajweedAyah, RULES, LEGEND } from '../public/js/tajweed.js';
import { splitWords } from '../public/js/recitation/arabic.js';

const quran = createRequire(import.meta.url)('quran-json/dist/quran.json');
const ayah = (s, a) => quran[s - 1].verses[a - 1].text;

// rules found in one word of an ayah, as "letters=rule"
function rulesIn(s, a, wordIndex) {
  const w = tajweedAyah(ayah(s, a))[wordIndex];
  return w.segs.filter((x) => x.rule).map((x) => x.rule);
}

test('every word of the Quran keeps its text and matches splitWords', () => {
  for (const s of quran) {
    for (const v of s.verses) {
      const words = tajweedAyah(v.text);
      assert.deepEqual(words.map((w) => w.text), splitWords(v.text), `${s.id}:${v.id}`);
      for (const w of words) for (const seg of w.segs) assert.ok(seg.rule === null || RULES[seg.rule], seg.rule);
    }
  }
});

test('madd lengths: lazim 6, muttasil and munfasil 4–5, arid at the stop', () => {
  assert.deepEqual(rulesIn(2, 1, 0), ['madd-6']);                     // الٓمٓ
  assert.ok(rulesIn(1, 7, 8).includes('madd-6'));                      // ٱلضَّآلِّينَ
  assert.ok(rulesIn(1, 7, 8).includes('madd-2'));                      // …لِّينَ at the stop
  assert.deepEqual(rulesIn(2, 20, 5), ['madd-5']);                     // أَضَآءَ
  assert.deepEqual(rulesIn(2, 4, 2), ['madd-4']);                      // بِمَآ أُنزِلَ
  assert.deepEqual(rulesIn(106, 4, 6), ['madd-leen']);                 // خَوۡفِۭ
  assert.ok(!rulesIn(2, 4, 9).includes('madd-6'), 'ٱلۡأٓخِرَةِ is only a 2-count madd badal');
});

test('noon sakinah and tanween: ikhfa, iqlab, idgham, izhar', () => {
  assert.deepEqual(rulesIn(113, 2, 0), ['ikhfa']);                     // مِن شَرِّ
  assert.deepEqual(rulesIn(112, 4, 1), ['idgham']);                    // يَكُن لَّهُۥ
  assert.deepEqual(rulesIn(106, 4, 3), ['idgham-ghunnah']);            // جُوعٖ وَءَامَنَهُم
  assert.deepEqual(rulesIn(2, 19, 1), ['idgham-ghunnah']);             // كَصَيِّبٖ مِّنَ
  assert.ok(!rulesIn(106, 4, 5).includes('ikhfa'), 'مِّنۡ خَوۡفِۭ is izhar');
  const iqlab = tajweedAyah(ayah(2, 27)).flatMap((w) => w.segs).filter((x) => x.rule === 'iqlab');
  assert.ok(iqlab.length, 'مِنۢ بَعۡدِ is iqlab');
});

test('ghunnah, meem sakinah, qalqalah and silent letters', () => {
  assert.deepEqual(rulesIn(2, 6, 0), ['ghunnah']);                     // إِنَّ
  assert.deepEqual(rulesIn(2, 20, 6), ['idgham-shafawi']);             // لَهُم مَّشَوۡاْ
  assert.deepEqual(rulesIn(2, 4, 8), ['qalqalah']);                    // قَبۡلِكَ
  assert.deepEqual(rulesIn(113, 2, 3), ['qalqalah']);                  // خَلَقَ at the stop
  assert.deepEqual(rulesIn(1, 1, 1), ['silent']);                      // ٱللَّهِ: hamzat al-wasl and lam
  assert.deepEqual(rulesIn(1, 1, 0), [], 'the first word keeps its letters');
});

test('the legend explains every rule it lists', () => {
  for (const k of LEGEND) assert.ok(RULES[k].how.length > 20 && RULES[k].counts, k);
});
