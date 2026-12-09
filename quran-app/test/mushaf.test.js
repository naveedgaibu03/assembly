import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, PAGE_STARTS, ayahsOnPage, pageOf, juzOf, hizbOf, toGlobal, fromGlobal, juzFirstPage, AYAH_COUNTS } from '../public/js/mushaf-data.js';

test('global numbering round-trips over the whole Quran', () => {
  let g = 1;
  for (let s = 1; s <= 114; s++) for (let a = 1; a <= AYAH_COUNTS[s - 1]; a++, g++) {
    assert.equal(toGlobal(s, a), g);
    assert.deepEqual(fromGlobal(g), { surah: s, ayah: a });
  }
  assert.equal(g - 1, 6236);
});

test('every ayah is on exactly one page, in order', () => {
  let n = 0;
  for (let p = 1; p <= PAGES; p++) {
    const list = ayahsOnPage(p);
    assert.ok(list.length > 0, `page ${p}`);
    for (const { surah, ayah } of list) assert.equal(pageOf(surah, ayah), p);
    n += list.length;
  }
  assert.equal(n, 6236);
  assert.equal(PAGE_STARTS.length, PAGES + 1);
});

test('well-known page, juz and hizb positions of the Madani mushaf', () => {
  assert.deepEqual(ayahsOnPage(1).at(-1), { surah: 1, ayah: 7 });
  assert.deepEqual(ayahsOnPage(2)[0], { surah: 2, ayah: 1 });
  assert.deepEqual(ayahsOnPage(3)[0], { surah: 2, ayah: 6 });
  assert.equal(pageOf(2, 255), 42);
  assert.equal(pageOf(18, 1), 293);
  assert.equal(pageOf(36, 1), 440);
  assert.equal(pageOf(67, 1), 562);
  assert.equal(pageOf(114, 6), 604);
  assert.equal(juzOf(2, 142), 2);
  assert.equal(juzOf(78, 1), 30);
  assert.equal(juzFirstPage(30), 582);
  assert.deepEqual(hizbOf(1, 1), { hizb: 1, quarter: 0 });
  assert.deepEqual(hizbOf(2, 26), { hizb: 1, quarter: 1 });
});
