// Synthetic "recitation" pitch tracks in a given maqam, for testing.
// Melodies wander over the scale with a pull towards the lower notes, most
// phrases come to rest on the tonic, and every note carries realistic
// imperfections: off-pitch intonation, vibrato, glides between notes, quick
// ornaments, jitter and occasional outliers from the pitch detector.
import { BY_ID } from '../../public/js/maqam/templates.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

export function scaleOf(id) {
  const main = BY_ID[id].degrees.filter(([, w]) => w > 0.3).map(([c]) => c).sort((a, b) => a - b);
  const out = [];
  for (let o = -1; o <= 1; o++) for (const c of main) out.push(c + 1200 * o);
  return out; // index 7 = tonic
}

// Returns [{t, hz}] frames (every `step` s) plus `silences` [{t}] markers.
export function synthTrack(id, tonicHz, { seconds = 30, seed = 1, intonation = 12, vibrato = 20, step = 0.03, finalOnTonic = 0.55, outliers = 0.02 } = {}) {
  const r = rng(seed);
  const scale = scaleOf(id);
  const T = 7; // tonic index
  const frames = [];
  let t = 0, voiced = 0, idx = T, prevC = scale[T];
  while (voiced < seconds) {
    const notes = 6 + Math.floor(r() * 11);
    for (let n = 0; n < notes; n++) {
      const last = n === notes - 1;
      if (last) {
        idx = r() < finalOnTonic ? T : T + [1, 2, 3, 4, -1][Math.floor(r() * 5)];
      } else {
        // Random step with a pull towards the tonic … fifth region.
        const pull = idx > T + 4 ? -1 : idx < T - 1 ? 1 : 0;
        idx += Math.round(gauss(r) * 1.2) + (r() < 0.4 ? pull : 0);
        idx = Math.max(T - 3, Math.min(T + 8, idx));
      }
      const target = scale[idx] + gauss(r) * intonation;
      const dur = last ? 0.5 + r() * 0.7 : 0.12 + r() * 0.4;
      const ornament = !last && r() < 0.15 ? scale[idx + (r() < 0.5 ? 1 : -1)] ?? target : null;
      const vibRate = 4.5 + r() * 2;
      for (let s = 0; s < dur; s += step) {
        let c;
        if (s < 0.05) c = prevC + (target - prevC) * (s / 0.05);               // glide
        else if (ornament != null && s > 0.05 && s < 0.13) c = ornament;      // quick turn
        else c = target + (dur > 0.3 ? vibrato * Math.sin(2 * Math.PI * vibRate * s) : 0);
        c += gauss(r) * 4;
        if (r() < outliers) c += (r() < 0.5 ? 1 : -1) * (200 + r() * 600);
        frames.push({ t, hz: tonicHz * 2 ** (c / 1200) });
        t += step; voiced += step;
      }
      prevC = target;
      if (!last && r() < 0.15) t += 0.06 + r() * 0.08; // consonant gap
    }
    const gap = 0.35 + r() * 0.7;
    frames.push({ t: t + gap / 2, silence: true });
    t += gap;
  }
  return frames;
}

export function feed(analyzer, frames) {
  for (const f of frames) f.silence ? analyzer.markSilence(f.t) : analyzer.addPitch(f.hz, f.t);
  analyzer.markSilence(Infinity);
  return analyzer.result();
}
