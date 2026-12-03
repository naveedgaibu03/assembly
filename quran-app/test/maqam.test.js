import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yin } from '../public/js/maqam/pitch.js';
import { MaqamAnalyzer, hzToCents } from '../public/js/maqam/analyzer.js';
import { MAQAMAT, noteName, steps } from '../public/js/maqam/templates.js';
import { synthTrack, feed, rng } from './helpers/synth-maqam.js';

const SR = 48000;
// A voice-like tone: fundamental plus decaying harmonics, optional noise.
function voice(hz, n = 2048, { noise = 0, phase = 0 } = {}) {
  const r = rng(Math.round(hz * 1000));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let h = 1; h <= 8; h++) s += Math.sin(2 * Math.PI * hz * h * (i / SR) + phase * h) / h ** 1.2;
    out[i] = 0.3 * s + noise * (r() * 2 - 1);
  }
  return out;
}

test('YIN finds the pitch of voice-like tones within 5 cents', () => {
  for (const hz of [82, 110, 147.3, 196, 261.6, 330, 523]) {
    const p = yin(voice(hz, 2048, { noise: 0.05 }), SR);
    assert.ok(p, `no pitch for ${hz}`);
    const err = Math.abs(1200 * Math.log2(p.freq / hz));
    assert.ok(err < 5, `${hz} Hz detected as ${p.freq.toFixed(2)} (${err.toFixed(1)} cents)`);
  }
});

test('YIN rejects silence and noise', () => {
  assert.equal(yin(new Float32Array(2048), SR), null);
  const r = rng(7);
  const noise = Float32Array.from({ length: 2048 }, () => r() * 2 - 1);
  assert.equal(yin(noise, SR), null);
});

test('note names use quarter tones', () => {
  assert.equal(noteName(0), 'A4');
  assert.equal(noteName(hzToCents(146.83)), 'D3');
  assert.equal(noteName(-550), 'E½♭4');
  assert.deepEqual(steps(MAQAMAT.find((m) => m.id === 'bayati')).slice(0, 3), ['¾', '¾', '1']);
  assert.deepEqual(steps(MAQAMAT.find((m) => m.id === 'hijaz')).slice(0, 3), ['½', '1½', '½']);
});

test('nothing is reported before enough has been heard', () => {
  const a = new MaqamAnalyzer();
  assert.equal(a.result().ready, false);
  const res = feed(a, synthTrack('bayati', 140, { seconds: 4, seed: 3 }));
  assert.equal(res.ready, false);
  assert.ok(res.voicedSeconds > 3 && res.voicedSeconds < 6);
});

// Synthetic recitation across all eight maqamat and random tonics (95–245 Hz),
// with imperfect intonation, vibrato, glides, ornaments and detector outliers.
function accuracy(seconds, trials = 15, opts = {}) {
  const r = rng(seconds * 31 + trials);
  let right = 0, tonicRight = 0, n = 0, confidentWrong = 0, confident = 0;
  for (const m of MAQAMAT) {
    for (let k = 0; k < trials; k++) {
      const tonic = 95 * 2 ** (r() * 1.35);
      const res = feed(new MaqamAnalyzer(), synthTrack(m.id, tonic, { seconds, seed: 7919 * k + m.id.charCodeAt(0), ...opts }));
      const top = res.ranked[0];
      n++;
      const ok = top.id === m.id;
      if (ok) {
        right++;
        if (Math.abs(1200 * Math.log2(top.tonicHz / tonic)) < 50) tonicRight++;
      }
      if (res.confidence >= 0.6) { confident++; if (!ok) confidentWrong++; }
    }
  }
  return { acc: right / n, tonic: tonicRight / right, confidentPrecision: 1 - confidentWrong / confident, confident };
}

test('detects the maqam of 30 s of synthetic recitation', () => {
  const r = accuracy(30);
  assert.ok(r.acc >= 0.9, `accuracy ${(r.acc * 100).toFixed(1)}%`);
  assert.ok(r.tonic >= 0.95, `tonic accuracy ${(r.tonic * 100).toFixed(1)}%`);
  assert.ok(r.confidentPrecision >= 0.93, `"confident" precision ${(r.confidentPrecision * 100).toFixed(1)}%`);
});

test('accuracy improves with listening time', () => {
  const short = accuracy(12).acc, long = accuracy(60).acc;
  assert.ok(long >= 0.92, `60 s accuracy ${(long * 100).toFixed(1)}%`);
  assert.ok(long > short);
});

test('follows a change of maqam mid-recitation', () => {
  const a = new MaqamAnalyzer();
  feed(a, synthTrack('bayati', 140, { seconds: 40, seed: 11 }));
  assert.equal(a.result().ranked[0].id, 'bayati');
  const later = synthTrack('hijaz', 140, { seconds: 70, seed: 12 }).map((f) => ({ ...f, t: f.t + 1000 }));
  assert.equal(feed(a, later).ranked[0].id, 'hijaz');
});

test('end to end: synthesised audio → YIN → maqam', () => {
  // Render a pitch track to audio frames the way the browser would hand them over.
  for (const [id, tonic] of [['hijaz', 123], ['rast', 175], ['saba', 150]]) {
    const track = synthTrack(id, tonic, { seconds: 25, seed: 5 });
    const a = new MaqamAnalyzer();
    let phase = 0;
    for (const f of track) {
      if (f.silence) { a.markSilence(f.t); continue; }
      const frame = voice(f.hz, 2048, { noise: 0.03, phase });
      phase += 2 * Math.PI * f.hz * 0.03;
      const p = yin(frame, SR);
      if (p && p.clarity > 0.8) a.addPitch(p.freq, f.t);
    }
    a.markSilence(Infinity);
    const res = a.result();
    assert.equal(res.ranked[0].id, id, `${id} detected as ${res.ranked[0].id}`);
    assert.ok(Math.abs(1200 * Math.log2(res.ranked[0].tonicHz / tonic)) < 50, `${id} tonic ${res.ranked[0].tonicName}`);
  }
});
