// Live maqam detection in the browser: reads audio from the microphone or
// from an <audio> element through the Web Audio API, tracks the pitch every
// 30 ms and feeds a MaqamAnalyzer.
//
// Events: 'pitch' (detail: {hz, cents} or null) on every frame,
//         'update' (detail: analyser result) about twice a second.

import { yin, rms } from './pitch.js';
import { MaqamAnalyzer } from './analyzer.js';

const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
let ctx = null;
const elementSources = new WeakMap();

function audioContext() {
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// An <audio> element can only be connected to Web Audio once, and after that
// its sound always goes through the graph – so connect it once, for good,
// straight to the speakers. Must be called from a click (autoplay rules).
export function routeElement(el) {
  if (!AC) return null;
  const c = audioContext();
  let src = elementSources.get(el);
  if (!src) {
    src = c.createMediaElementSource(el);
    src.connect(c.destination);
    elementSources.set(el, src);
  }
  return src;
}

export class MaqamListener extends EventTarget {
  static get supported() { return !!AC; }
  static get micSupported() { return !!(AC && navigator.mediaDevices?.getUserMedia); }

  constructor(options = {}) {
    super();
    this.analyzer = options.analyzer || new MaqamAnalyzer(options);
    this.active = false;
  }

  async useMic() {
    const stream = await navigator.mediaDevices.getUserMedia({
      // Raw signal: echo cancellation and noise suppression bend the pitch.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (this.stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
    this.stream = stream;
    this.source = audioContext().createMediaStreamSource(stream);
    this.attach(this.source, true);
  }

  useElement(el) {
    const src = routeElement(el);
    if (src) this.attach(src, false);
  }

  attach(src, isMic) {
    const c = audioContext();
    this.node = c.createAnalyser();
    this.node.fftSize = 2048;
    src.connect(this.node);
    this.src = src;
    this.isMic = isMic;
    this.buf = new Float32Array(this.node.fftSize);
    this.noise = 0.004;
    this.lastEmit = 0;
    this.active = true;
    this.timer = setInterval(() => this.tick(), 30);
  }

  tick() {
    const c = audioContext();
    this.node.getFloatTimeDomainData(this.buf);
    const t = performance.now() / 1000;
    const level = rms(this.buf);
    // Adaptive noise floor so a fan or room hum is not taken for a voice.
    this.noise = level < this.noise ? level : this.noise * 0.999 + level * 0.001;
    const gate = Math.max(this.isMic ? 0.01 : 0.004, this.noise * 2.5);
    let pitch = null;
    if (level > gate) {
      const p = yin(this.buf, c.sampleRate);
      if (p && p.clarity > 0.8) {
        pitch = p;
        this.analyzer.addPitch(p.freq, t);
      }
    }
    if (!pitch) this.analyzer.markSilence(t);
    this.dispatchEvent(new CustomEvent('pitch', { detail: pitch && { hz: pitch.freq, cents: this.analyzer.current } }));
    if (t - this.lastEmit > 0.5) {
      this.lastEmit = t;
      this.dispatchEvent(new CustomEvent('update', { detail: this.analyzer.result() }));
    }
  }

  result() { return this.analyzer.result(); }

  stop() {
    this.stopped = true;
    if (!this.active) return;
    this.active = false;
    clearInterval(this.timer);
    try { this.src.disconnect(this.node); } catch { /* already gone */ }
    if (this.isMic) {
      try { this.src.disconnect(); } catch { /* ignore */ }
      this.stream?.getTracks().forEach((tr) => tr.stop());
    }
    this.dispatchEvent(new CustomEvent('update', { detail: this.analyzer.result() }));
  }
}
