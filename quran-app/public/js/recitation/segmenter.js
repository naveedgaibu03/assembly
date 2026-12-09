// Audio plumbing for the Quran speech model, kept free of browser APIs so it
// can be tested: resampling to 16 kHz, and cutting a recitation into phrases
// at the reciter's natural pauses (between ayahs and at waqf signs).

export const RATE = 16000;

// Streaming resampler with a simple anti-aliasing average.
export class Resampler {
  constructor(fromRate, toRate = RATE) {
    this.ratio = fromRate / toRate;
    this.pos = 0;       // fractional read position in the incoming stream
    this.tail = new Float32Array(0);
  }
  push(input) {
    const buf = new Float32Array(this.tail.length + input.length);
    buf.set(this.tail); buf.set(input, this.tail.length);
    const r = this.ratio, half = Math.max(0, Math.floor(r / 2));
    const out = [];
    while (this.pos + half + 1 < buf.length) {
      const c = Math.floor(this.pos);
      let s = 0, n = 0;
      for (let k = c - half; k <= c + half; k++) if (k >= 0) { s += buf[k]; n++; }
      out.push(s / n);
      this.pos += r;
    }
    const keep = Math.max(0, Math.floor(this.pos) - half);
    this.tail = buf.subarray(keep);
    this.pos -= keep;
    return Float32Array.from(out);
  }
}

const FRAME = 480; // 30 ms at 16 kHz

/**
 * Collects 16 kHz audio and hands out phrases:
 *  - a phrase ends after `endSilenceMs` of quiet following real speech,
 *  - or, for long breaths, at the quietest moment once `maxMs` is reached.
 * A little audio before the speech starts is kept so first letters are not cut.
 */
export class Segmenter {
  constructor({ endSilenceMs = 650, minSpeechMs = 350, maxMs = 12000, preRollMs = 240, onSegment = () => {} } = {}) {
    Object.assign(this, { endSilenceMs, minSpeechMs, maxMs, preRollMs, onSegment });
    this.noise = 0.004;
    this.pending = new Float32Array(0); // < 1 frame
    this.frames = [];                    // current phrase: [{data, rms, voiced}]
    this.speechMs = 0;
    this.silentMs = 0;
    this.inSpeech = false;
  }

  get level() { return this.lastRms || 0; }

  // Speech threshold follows the room's background noise.
  threshold() { return Math.max(0.008, this.noise * 3.5); }

  push(samples) {
    const buf = new Float32Array(this.pending.length + samples.length);
    buf.set(this.pending); buf.set(samples, this.pending.length);
    let i = 0;
    for (; i + FRAME <= buf.length; i += FRAME) this.frame(buf.subarray(i, i + FRAME));
    this.pending = buf.slice(i);
  }

  frame(data) {
    let s = 0;
    for (let i = 0; i < data.length; i++) s += data[i] * data[i];
    const rms = Math.sqrt(s / data.length);
    this.lastRms = rms;
    // The first half second (before anyone recites) measures the room.
    this.count = (this.count || 0) + 1;
    if (this.count <= 15) { this.noise = this.count === 1 ? rms : this.noise * 0.8 + rms * 0.2; return; }
    const voiced = rms > this.threshold();
    // Background level = a slow minimum: follows quiet moments down quickly,
    // rises only gradually (about 3x per 20 s) so speech never inflates it.
    if (rms < this.noise) this.noise = this.noise * 0.7 + rms * 0.3;
    else this.noise = Math.min(rms, this.noise * 1.0016);
    this.frames.push({ data: Float32Array.from(data), rms, voiced });

    if (voiced) { this.speechMs += 30; this.silentMs = 0; this.inSpeech = this.inSpeech || this.speechMs >= 90; }
    else this.silentMs += 30;

    if (!this.inSpeech) {
      // Not speaking yet: keep only the pre-roll.
      const keep = Math.ceil(this.preRollMs / 30);
      if (this.frames.length > keep) this.frames.splice(0, this.frames.length - keep);
      if (!voiced) this.speechMs = Math.max(0, this.speechMs - 30);
      return;
    }
    if (this.silentMs >= this.endSilenceMs) return this.cut(this.frames.length);
    if (this.frames.length * 30 >= this.maxMs) {
      // Cut at the quietest frame in the last 3 seconds.
      const from = Math.max(1, this.frames.length - 100);
      let q = from;
      for (let k = from; k < this.frames.length; k++) if (this.frames[k].rms < this.frames[q].rms) q = k;
      this.cut(q + 1);
    }
  }

  cut(n) {
    const take = this.frames.splice(0, n);
    const speech = take.filter((f) => f.voiced).length * 30;
    if (speech >= this.minSpeechMs) {
      // Drop most of the trailing silence; keep 150 ms.
      let end = take.length;
      while (end > 0 && !take[end - 1].voiced) end--;
      end = Math.min(take.length, end + 5);
      this.onSegment(concat(take.slice(0, end)));
    }
    const rest = this.frames;
    this.inSpeech = rest.some((f) => f.voiced);
    this.speechMs = rest.filter((f) => f.voiced).length * 30;
    this.silentMs = 0;
  }

  // The phrase so far (for a live preview), or null.
  current() {
    return this.inSpeech && this.frames.length * 30 >= 900 ? concat(this.frames) : null;
  }

  // End of recitation: hand over whatever is left.
  flush() {
    if (this.inSpeech) this.cut(this.frames.length);
    this.frames = [];
  }
}

function concat(frames) {
  const out = new Float32Array(frames.length * FRAME);
  frames.forEach((f, i) => out.set(f.data, i * FRAME));
  return out;
}
