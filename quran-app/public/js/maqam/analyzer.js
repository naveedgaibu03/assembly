// Maqam estimation from a stream of pitch measurements.
//
// 1. Every steadily held note adds to a histogram of pitch classes (one octave,
//    5-cent bins), so the histogram shows which notes the reciter uses and
//    exactly how far apart they are – including quarter tones.
// 2. The note a phrase comes to rest on (the qarar) is remembered: reciters
//    return to the maqam's tonic at the end of most phrases.
// 3. Every likely tonic is tried against every maqam's scale template; the
//    best fit, weighted by how strongly that tonic is used, wins.
//
// Older notes fade out (memorySeconds), so a change of maqam mid-recitation
// is picked up. Pure logic – no browser APIs – so it can be unit-tested.

import { MAQAMAT, noteName } from './templates.js';

export const BINS = 240;
const BIN = 1200 / BINS;            // 5 cents
const SMOOTH_SIGMA = 15;            // cents, smoothing of the histogram
const TEMPLATE_SIGMA = 25;          // cents, tolerance of the templates
const STABLE_CENTS = 30;            // a note counts as held if it stays within this
const MAX_FRAME_GAP = 0.25;         // s: a longer gap ends the phrase
const MIN_PHRASE = 0.45;            // s of voiced audio for a phrase final to count
const TONIC_WEIGHT = 0.3;           // how much the tonic evidence weighs against the scale fit
const FINALS_SHARE = 0.85;          // tonic evidence: phrase endings vs. time spent on the note

export const hzToCents = (hz) => 1200 * Math.log2(hz / 440); // relative to A4
const mod = (n, m) => ((n % m) + m) % m;
const circDist = (a, b) => { const d = mod(a - b, 1200); return Math.min(d, 1200 - d); };

function gaussianKernel(sigmaCents) {
  const r = Math.ceil((3 * sigmaCents) / BIN);
  const k = [];
  for (let i = -r; i <= r; i++) k.push(Math.exp(-0.5 * ((i * BIN) / sigmaCents) ** 2));
  return { r, k };
}
const SMOOTH = gaussianKernel(SMOOTH_SIGMA);

function smoothCircular(h) {
  const out = new Float64Array(BINS);
  for (let i = 0; i < BINS; i++) {
    if (!h[i]) continue;
    for (let j = -SMOOTH.r; j <= SMOOTH.r; j++) out[mod(i + j, BINS)] += h[i] * SMOOTH.k[j + SMOOTH.r];
  }
  return out;
}

// Template vectors for each maqam with the tonic at bin 0.
const TEMPLATES = MAQAMAT.map((m) => {
  const v = new Float64Array(BINS);
  for (const [cents, w] of m.degrees) {
    for (let i = 0; i < BINS; i++) {
      const d = circDist(i * BIN, cents);
      v[i] = Math.max(v[i], w * Math.exp(-0.5 * (d / TEMPLATE_SIGMA) ** 2));
    }
  }
  const norm = Math.hypot(...v);
  return { maqam: m, v, norm };
});

export class MaqamAnalyzer {
  constructor({ memorySeconds = 75, minVoicedSeconds = 8 } = {}) {
    this.memory = memorySeconds;
    this.minVoiced = minVoicedSeconds;
    this.reset();
  }

  reset() {
    this.hist = new Float64Array(BINS);
    this.finals = [];       // {pc, w, at} – at = voiced clock
    this.recent = [];       // last few pitches (cents) for stability
    this.phrase = [];       // stable pitches of the current phrase {c, t}
    this.phraseVoiced = 0;
    this.lastT = null;
    this.voiced = 0;        // seconds of pitched audio heard (the analyser's clock)
    this.abs = [];          // recent held notes, absolute cents, to find the octave
    this.current = null;    // last pitch in cents (for a live display)
  }

  // One pitch measurement: frequency in Hz at time t (seconds).
  addPitch(hz, t, weight = 1) {
    if (!(hz > 0)) return;
    if (this.lastT != null && t - this.lastT > MAX_FRAME_GAP) this.endPhrase();
    const dt = this.lastT == null ? 0.03 : Math.min(Math.max(t - this.lastT, 0.005), 0.1);
    this.lastT = t;
    const c = hzToCents(hz);
    this.current = c;
    this.voiced += dt;
    this.phraseVoiced += dt;

    // Fade older material, measured in voiced time so pauses do not erase it.
    const fade = Math.exp(-dt / this.memory);
    for (let i = 0; i < BINS; i++) this.hist[i] *= fade;

    this.recent.push(c);
    if (this.recent.length > 5) this.recent.shift();
    if (this.recent.length < 3) return;
    const sorted = [...this.recent].sort((a, b) => a - b);
    const median = sorted[sorted.length >> 1];
    if (Math.abs(c - median) > STABLE_CENTS || sorted.at(-1) - sorted[0] > 2.5 * STABLE_CENTS) return; // gliding

    // Linear split between the two nearest bins.
    const pos = mod(c, 1200) / BIN;
    const lo = Math.floor(pos), frac = pos - lo;
    this.hist[mod(lo, BINS)] += weight * dt * (1 - frac);
    this.hist[mod(lo + 1, BINS)] += weight * dt * frac;

    this.phrase.push({ c, t });
    this.abs.push(c);
    if (this.abs.length > 4000) this.abs.splice(0, 1000);
  }

  // A silent or unpitched moment: ends the current phrase.
  markSilence(t) {
    if (this.lastT != null && t - this.lastT > MAX_FRAME_GAP) this.endPhrase();
  }

  endPhrase() {
    const p = this.phrase;
    if (this.phraseVoiced >= MIN_PHRASE && p.length >= 4) {
      // The note held at the very end of the phrase.
      const end = p.at(-1).t;
      const tail = p.filter((x) => end - x.t <= 0.3).map((x) => x.c).sort((a, b) => a - b);
      const c = tail[tail.length >> 1];
      this.finals.push({ pc: mod(c, 1200), w: Math.min(1, this.phraseVoiced / 2), at: this.voiced });
      if (this.finals.length > 60) this.finals.shift();
    }
    this.phrase = [];
    this.phraseVoiced = 0;
    this.recent = [];
    this.lastT = null;
  }

  // Current estimate.
  result() {
    const H = smoothCircular(this.hist);
    const total = H.reduce((a, b) => a + b, 0);
    const base = { ready: false, voicedSeconds: this.voiced, needSeconds: this.minVoiced, ranked: [], confidence: 0, histogram: null, current: this.current };
    if (total <= 0) return base;
    let maxH = 0;
    for (const x of H) maxH = Math.max(maxH, x);
    const normH = Math.hypot(...H);

    // Phrase finals, faded like the histogram, with the phrase in progress.
    const finals = this.finals.map((f) => ({ pc: f.pc, w: f.w * Math.exp(-(this.voiced - f.at) / this.memory) }));
    const finalTotal = finals.reduce((a, f) => a + f.w, 0);

    // Candidate tonics: histogram peaks and the notes phrases end on.
    const cands = [];
    for (let i = 0; i < BINS; i++) {
      const v = H[i];
      if (v >= 0.12 * maxH && v >= H[mod(i - 1, BINS)] && v > H[mod(i + 1, BINS)]) cands.push(i);
    }
    for (const f of finals) {
      if (f.w < 0.05) continue;
      // Move to the nearest histogram peak within 30 cents.
      let best = Math.round(f.pc / BIN) % BINS;
      for (let j = -6; j <= 6; j++) if (H[mod(best + j, BINS)] > H[best]) best = mod(best + j, BINS);
      cands.push(best);
    }
    const unique = [...new Set(cands)];

    const finalsNear = (bin) => finals.reduce((a, f) => a + (circDist(f.pc, bin * BIN) <= 35 ? f.w : 0), 0);
    const best = new Map(); // maqam id → best {score, tonic, fit}
    for (const t of unique) {
      const prior = finalTotal > 0
        ? (1 - FINALS_SHARE) * (H[t] / maxH) + FINALS_SHARE * (finalsNear(t) / finalTotal)
        : H[t] / maxH;
      for (const tpl of TEMPLATES) {
        let dot = 0;
        for (let i = 0; i < BINS; i++) dot += H[i] * tpl.v[mod(i - t, BINS)];
        const fit = dot / (normH * tpl.norm);
        const score = fit * (1 - TONIC_WEIGHT + TONIC_WEIGHT * prior);
        const cur = best.get(tpl.maqam.id);
        if (!cur || score > cur.score) best.set(tpl.maqam.id, { maqam: tpl.maqam, score, tonicBin: t, fit, prior });
      }
    }
    const ranked = [...best.values()].sort((a, b) => b.score - a.score).map((r) => ({
      id: r.maqam.id,
      name: r.maqam.name,
      arabic: r.maqam.arabic,
      score: r.score,
      fit: r.fit,
      tonicPc: r.tonicBin * BIN,
      ...this.tonicInfo(r.tonicBin * BIN),
    }));

    // Confidence: how clearly the winner beats the next maqam, and how much was heard.
    const [a, b] = ranked;
    const margin = b ? (a.score - b.score) / a.score : 1;
    const amount = Math.min(1, Math.max(0, (this.voiced - this.minVoiced * 0.5) / (this.minVoiced * 1.5)));
    const confidence = Math.min(1, margin / 0.12) * amount * Math.min(1, a.fit / 0.6);

    const histogram = Array.from(H, (x) => x / maxH);
    return { ...base, ready: this.voiced >= this.minVoiced, ranked, confidence, histogram };
  }

  // The tonic's absolute pitch: the octave in which it is sung most.
  tonicInfo(pc) {
    const counts = new Map();
    for (const c of this.abs) {
      if (circDist(c, pc) > 50) continue;
      const k = Math.round((c - pc) / 1200);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    let k = 0, n = -1;
    for (const [kk, nn] of counts) if (nn > n) { k = kk; n = nn; }
    const cents = pc + 1200 * k;
    return { tonicCents: cents, tonicHz: 440 * 2 ** (cents / 1200), tonicName: noteName(cents) };
  }
}

export function confidenceLabel(c) {
  return c >= 0.6 ? 'confident' : c >= 0.3 ? 'fairly sure' : 'unsure';
}
