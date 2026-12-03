// Pitch detection for a single voice using the YIN algorithm
// (de Cheveigné & Kawahara, 2002). Works on one frame of samples and returns
// the fundamental frequency, or null when the frame is not clearly pitched
// (silence, consonants, noise).

export function yin(frame, sampleRate, { minHz = 70, maxHz = 1000, threshold = 0.15 } = {}) {
  // Halve the sample rate for speed; a voice's fundamental is far below it.
  let x = frame, sr = sampleRate;
  if (sr > 30000) {
    x = new Float32Array(frame.length >> 1);
    for (let i = 0; i < x.length; i++) x[i] = (frame[2 * i] + frame[2 * i + 1]) * 0.5;
    sr /= 2;
  }
  const tauMin = Math.max(2, Math.floor(sr / maxHz));
  const tauMax = Math.min(Math.ceil(sr / minHz), x.length >> 1);
  const W = x.length - tauMax;
  if (W < 32) return null;

  // Difference function and its cumulative-mean-normalised form.
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) { const v = x[j] - x[j + tau]; s += v * v; }
    d[tau] = s;
  }
  const dn = new Float32Array(tauMax + 1);
  dn[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    running += d[tau];
    dn[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }

  // First dip below the threshold, then follow it down to its minimum.
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (dn[t] < threshold) {
      while (t + 1 < tauMax && dn[t + 1] < dn[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;

  // Parabolic interpolation for sub-sample precision.
  let better = tau;
  if (tau > 1 && tau < tauMax) {
    const a = dn[tau - 1], b = dn[tau], c = dn[tau + 1];
    const den = a + c - 2 * b;
    if (den > 0) better = tau + (a - c) / (2 * den);
  }
  const freq = sr / better;
  if (freq < minHz || freq > maxHz) return null;
  return { freq, clarity: 1 - dn[tau] };
}

export function rms(frame) {
  let s = 0;
  for (let i = 0; i < frame.length; i++) s += frame[i] * frame[i];
  return Math.sqrt(s / frame.length);
}
