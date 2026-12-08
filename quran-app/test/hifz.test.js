import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordSession, dueRanges, streak, surahProgress, weakWords, emptyMemory, INTERVALS } from '../public/js/hifz.js';

const DAY = 86400000;
// Surah 1 shape: ayah 1 has 4 words, ayah 2 has 4, ayah 3 has 2.
const words = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3].map((ayah) => ({ surah: 1, ayah }));
const ok = (n) => Array(n).fill('correct');
const t0 = new Date('2026-03-01T10:00:00').getTime();

test('a clean hifz recitation moves ayahs up and schedules them later', () => {
  let mem = recordSession(emptyMemory(), { words, status: ok(10), from: 0, to: 10, now: t0, mode: 'hifz' });
  assert.equal(mem.ayahs['1:1'].box, 0);
  assert.equal(mem.ayahs['1:1'].due, t0 + INTERVALS[0] * DAY);
  mem = recordSession(mem, { words, status: ok(10), from: 0, to: 10, now: t0 + DAY, mode: 'hifz' });
  assert.equal(mem.ayahs['1:1'].box, 1);
  assert.deepEqual(dueRanges(mem, t0 + DAY), []);
  assert.deepEqual(dueRanges(mem, t0 + 4 * DAY).map((r) => [r.from, r.to, r.count]), [[1, 3, 3]]);
});

test('a slip sends the ayah back and remembers the weak word', () => {
  let mem = emptyMemory();
  for (let d = 0; d < 4; d++) mem = recordSession(mem, { words, status: ok(10), from: 0, to: 10, now: t0 + d * DAY, mode: 'hifz' });
  assert.equal(mem.ayahs['1:2'].box, 3);
  const status = ok(10); status[5] = 'skipped';
  mem = recordSession(mem, { words, status, from: 0, to: 10, now: t0 + 5 * DAY, mode: 'hifz' });
  assert.equal(mem.ayahs['1:2'].box, 1);
  assert.equal(mem.ayahs['1:1'].box, 4);
  assert.deepEqual([...weakWords(mem, 1)], ['2:1']);
  assert.deepEqual(surahProgress(mem), { 1: { learning: 1, mastered: 2 } });
  // getting it right twice clears it
  mem = recordSession(mem, { words, status: ok(10), from: 0, to: 10, now: t0 + 6 * DAY });
  mem = recordSession(mem, { words, status: ok(10), from: 0, to: 10, now: t0 + 7 * DAY });
  assert.equal(weakWords(mem, 1).size, 0);
});

test('an ayah left half-way is not graded', () => {
  const mem = recordSession(emptyMemory(), { words, status: ok(10), from: 0, to: 6, now: t0, mode: 'hifz' });
  assert.ok(mem.ayahs['1:1']);
  assert.equal(mem.ayahs['1:2'], undefined);
});

test('streak counts consecutive days', () => {
  let mem = emptyMemory();
  for (const d of [0, 1, 2, 4, 5]) mem = recordSession(mem, { words, status: ok(10), from: 0, to: 4, now: t0 + d * DAY });
  assert.equal(streak(mem, t0 + 5 * DAY), 2);
  assert.equal(streak(mem, t0 + 6 * DAY), 2, 'still alive until the day ends');
  assert.equal(streak(mem, t0 + 7 * DAY), 0);
});
