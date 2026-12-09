import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Resampler, Segmenter, RATE } from '../public/js/recitation/segmenter.js';

function rng(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31); }

// Phrases of "voice" (a 180 Hz tone with harmonics) separated by pauses, over room noise.
function recitation(plan, { noise = 0.003, seed = 1 } = {}) {
  const r = rng(seed);
  const parts = [];
  for (const [kind, ms] of plan) {
    const n = Math.round((RATE * ms) / 1000);
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const v = kind === 'v' ? 0.2 * (Math.sin(2 * Math.PI * 180 * t) + 0.5 * Math.sin(2 * Math.PI * 360 * t)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 3 * t)) : 0;
      a[i] = v + noise * (r() * 2 - 1);
    }
    parts.push(a);
  }
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function feed(seg, audio, chunk = 4096) {
  for (let i = 0; i < audio.length; i += chunk) seg.push(audio.subarray(i, i + chunk));
}

test('resampling 48 kHz to 16 kHz keeps duration and pitch', () => {
  const rs = new Resampler(48000);
  const n = 48000;
  const input = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / 48000));
  let out = [];
  for (let i = 0; i < n; i += 1000) out.push(...rs.push(input.subarray(i, i + 1000)));
  assert.ok(Math.abs(out.length - 16000) < 10, `got ${out.length} samples`);
  // Count zero crossings: 440 Hz → about 880 per second.
  let z = 0;
  for (let i = 1; i < out.length; i++) if ((out[i - 1] < 0) !== (out[i] < 0)) z++;
  assert.ok(Math.abs(z - 880) < 10, `${z} zero crossings`);
});

test('a recitation is cut into phrases at the pauses', () => {
  const segs = [];
  const seg = new Segmenter({ onSegment: (p) => segs.push(p.length / RATE) });
  feed(seg, recitation([['s', 800], ['v', 2500], ['s', 900], ['v', 1800], ['s', 300], ['v', 1200], ['s', 1000], ['v', 3000], ['s', 1200]]));
  seg.flush();
  // The 300 ms breath does not split a phrase; the long pauses do.
  assert.equal(segs.length, 3, JSON.stringify(segs));
  assert.ok(segs[0] > 2.4 && segs[0] < 3.1, `first phrase ${segs[0]} s`);
  assert.ok(segs[1] > 3.1 && segs[1] < 3.8, `second phrase ${segs[1]} s`);
});

test('a short click or cough is ignored', () => {
  const segs = [];
  const seg = new Segmenter({ onSegment: (p) => segs.push(p) });
  feed(seg, recitation([['s', 1000], ['v', 150], ['s', 1500]]));
  seg.flush();
  assert.equal(segs.length, 0);
});

test('a very long breath is split at its quietest point', () => {
  const segs = [];
  const seg = new Segmenter({ maxMs: 12000, onSegment: (p) => segs.push(p.length / RATE) });
  // 20 s of recitation with only short 250 ms breaths.
  const plan = [['s', 500]];
  for (let k = 0; k < 10; k++) plan.push(['v', 1750], ['s', 250]);
  plan.push(['s', 1000]);
  feed(seg, recitation(plan));
  seg.flush();
  assert.ok(segs.length >= 2, JSON.stringify(segs));
  assert.ok(segs.every((s) => s <= 12.1), JSON.stringify(segs));
});

test('the phrase in progress is available for a live preview', () => {
  const seg = new Segmenter();
  feed(seg, recitation([['s', 400], ['v', 1500]]));
  const cur = seg.current();
  assert.ok(cur && cur.length / RATE > 1.2);
});

test('works in a noisier room', () => {
  const segs = [];
  const seg = new Segmenter({ onSegment: (p) => segs.push(p.length / RATE) });
  feed(seg, recitation([['s', 2000], ['v', 2000], ['s', 1000], ['v', 2000], ['s', 1500]], { noise: 0.02, seed: 4 }));
  seg.flush();
  assert.equal(segs.length, 2, JSON.stringify(segs));
});

test('a loud room (fan, air conditioner) is measured, not taken for speech', () => {
  const segs = [];
  const seg = new Segmenter({ onSegment: (p) => segs.push(p.length / RATE) });
  feed(seg, recitation([['s', 4000], ['v', 2000], ['s', 1200]], { noise: 0.05, seed: 9 }));
  seg.flush();
  assert.equal(segs.length, 1, JSON.stringify(segs));
  assert.ok(segs[0] < 2.8, JSON.stringify(segs));
});
