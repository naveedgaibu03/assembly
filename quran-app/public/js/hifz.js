// Hifz memory: what you have memorised, how well, and when to revise it.
//
// After every recitation each ayah you finished moves through Leitner boxes:
// recited without a single slip it moves up a box and comes back later; any
// wrong, skipped or prompted word sends it back down so it returns soon.
// Words you keep getting wrong are remembered as "weak spots".

const DAY = 86400000;
// Days until the next revision for each box.
export const INTERVALS = [1, 2, 4, 7, 15, 30, 60];
export const MASTERED_BOX = 3;

export const emptyMemory = () => ({ ayahs: {}, weak: {}, days: [] });

const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const BAD = new Set(['mistake', 'skipped', 'hinted']);

/**
 * Record one recitation.
 * words:  [{surah, ayah}] for the surah; status: per-word status strings;
 * [from, to): the word range that was recited. `complete(ayah)` says whether
 * the reciter reached the end of that ayah (a half-recited ayah is not graded).
 */
export function recordSession(mem, { words, status, from, to, now = Date.now(), mode = 'recite' }) {
  mem = { ...emptyMemory(), ...mem };
  const perAyah = new Map();
  for (let i = from; i < to; i++) {
    const w = words[i];
    const key = `${w.surah}:${w.ayah}`;
    if (!perAyah.has(key)) perAyah.set(key, { total: 0, bad: 0, close: 0, first: i });
    const a = perAyah.get(key);
    a.total++;
    const st = status[i];
    const k = i - a.first;
    const wk = `${key}:${k}`;
    if (BAD.has(st)) {
      a.bad++;
      mem.weak[wk] = Math.min(9, (mem.weak[wk] || 0) + 1);
    } else if (st === 'correct' || st === 'close') {
      if (st === 'close') a.close++;
      if (mem.weak[wk]) {
        mem.weak[wk] -= 0.5;
        if (mem.weak[wk] <= 0) delete mem.weak[wk];
      }
    }
  }
  // Only grade ayahs recited to their last word.
  const lastWord = new Map();
  words.forEach((w, i) => lastWord.set(`${w.surah}:${w.ayah}`, i));
  for (const [key, a] of perAyah) {
    if (lastWord.get(key) >= to) continue;
    const prev = mem.ayahs[key] || { box: -1, reps: 0 };
    const clean = a.bad === 0;
    // Reading with the text in view proves less than reciting from memory.
    const step = clean ? (mode === 'hifz' ? 1 : prev.box < 1 ? 1 : 0) : 0;
    const box = clean ? Math.min(INTERVALS.length - 1, Math.max(0, prev.box + step)) : Math.max(0, prev.box - 2);
    mem.ayahs[key] = {
      box,
      reps: prev.reps + 1,
      due: now + INTERVALS[box] * DAY,
      last: now,
      acc: Math.round(((a.total - a.bad - a.close * 0.5) / a.total) * 100),
    };
  }
  const today = dayKey(now);
  if (!mem.days.includes(today)) mem.days = [...mem.days, today].slice(-400);
  return mem;
}

/** Ayahs due for revision, joined into runs: [{surah, from, to, count, overdueDays}]. */
export function dueRanges(mem, now = Date.now()) {
  const due = Object.entries(mem.ayahs || {})
    .filter(([, v]) => v.due <= now)
    .map(([k, v]) => { const [s, a] = k.split(':').map(Number); return { s, a, late: (now - v.due) / DAY }; })
    .sort((x, y) => x.s - y.s || x.a - y.a);
  const out = [];
  for (const d of due) {
    const last = out[out.length - 1];
    if (last && last.surah === d.s && last.to === d.a - 1) { last.to = d.a; last.count++; last.overdueDays = Math.max(last.overdueDays, d.late); }
    else out.push({ surah: d.s, from: d.a, to: d.a, count: 1, overdueDays: d.late });
  }
  return out.sort((x, y) => y.overdueDays - x.overdueDays);
}

/** Consecutive days with at least one recitation, ending today (or yesterday). */
export function streak(mem, now = Date.now()) {
  const days = new Set(mem.days || []);
  let t = now;
  if (!days.has(dayKey(t))) t -= DAY;
  let n = 0;
  while (days.has(dayKey(t))) { n++; t -= DAY; }
  return n;
}

/** Per surah: how many ayahs are memorised (box ≥ 3) and how many are being learnt. */
export function surahProgress(mem) {
  const out = {};
  for (const [k, v] of Object.entries(mem.ayahs || {})) {
    const s = Number(k.split(':')[0]);
    out[s] ||= { learning: 0, mastered: 0 };
    if (v.box >= MASTERED_BOX) out[s].mastered++;
    else out[s].learning++;
  }
  return out;
}

/** Word positions in a surah that keep going wrong: Set of "ayah:wordIndex". */
export function weakWords(mem, surah, min = 1) {
  const out = new Set();
  for (const [k, n] of Object.entries(mem.weak || {})) {
    const [s, a, w] = k.split(':');
    if (Number(s) === surah && n >= min) out.add(`${a}:${w}`);
  }
  return out;
}
