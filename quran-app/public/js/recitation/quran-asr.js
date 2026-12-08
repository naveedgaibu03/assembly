// Live recitation tracking with the Quran-trained speech model running in the
// Noor server on this computer. Same events as SpeechTracker, so the rest of
// the app does not care which one is used:
//   'interim' (phrase still being spoken), 'final' (a finished phrase),
//   'state' ('listening' | 'stopped'), 'error' ({code, message}), 'level' (0..1)
// Works in every modern browser – it only needs the microphone.

import { Resampler, Segmenter, RATE } from './segmenter.js';

const AC = globalThis.AudioContext || globalThis.webkitAudioContext;

async function post(path, body, type) {
  const res = await fetch(path, { method: 'POST', headers: type ? { 'content-type': type } : {}, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

export class QuranAsrTracker extends EventTarget {
  static get supported() { return Boolean(AC && navigator.mediaDevices?.getUserMedia); }

  constructor() {
    super();
    this.active = false;
    this.queue = Promise.resolve();
    this.busyInterim = false;
    this.pendingFinals = 0;
  }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (err) {
      this.emit('error', { code: 'not-allowed', message: 'Microphone permission was denied. Allow the microphone for this site and try again.' });
      this.emit('state', 'stopped');
      return;
    }
    this.active = true;
    this.ctx = new AC();
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
    this.resampler = new Resampler(this.ctx.sampleRate, RATE);
    this.segmenter = new Segmenter({ onSegment: (pcm) => this.recognise(pcm, true) });
    this.source = this.ctx.createMediaStreamSource(this.stream);
    // ScriptProcessor is old but works everywhere without an extra module file.
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    this.node.onaudioprocess = (e) => {
      if (!this.active) return;
      const pcm = this.resampler.push(e.inputBuffer.getChannelData(0));
      this.segmenter.push(pcm);
      this.emit('level', Math.min(1, this.segmenter.level * 12));
    };
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    this.source.connect(this.node);
    this.node.connect(mute).connect(this.ctx.destination);
    this.previewTimer = setInterval(() => this.preview(), 1300);
    this.emit('state', 'listening');
  }

  // Live preview of the phrase in progress, only when the model is free.
  preview() {
    if (!this.active || this.busyInterim || this.pendingFinals) return;
    const pcm = this.segmenter.current();
    if (!pcm) return;
    this.busyInterim = true;
    post('/api/asr/transcribe', pcm.buffer, 'application/octet-stream')
      .then((r) => { if (this.active && !this.pendingFinals) this.emit('interim', r.text); })
      .catch(() => {})
      .finally(() => { this.busyInterim = false; });
  }

  // Finished phrases are recognised strictly in order.
  recognise(pcm) {
    this.pendingFinals++;
    this.queue = this.queue.then(async () => {
      try {
        const r = await post('/api/asr/transcribe', pcm.buffer, 'application/octet-stream');
        if (r.text) this.emit('final', r.text);
        this.emit('interim', '');
      } catch (err) {
        this.emit('error', { code: err.status === 409 ? 'model-missing' : 'asr', message: err.status === 409 ? err.message : `Recognition failed: ${err.message}` });
        if (err.status === 409) this.stop();
      } finally {
        this.pendingFinals--;
      }
    });
    return this.queue;
  }

  // Stop listening; resolves once the last phrase has been recognised.
  async stop() {
    if (!this.active) return this.queue;
    this.active = false;
    clearInterval(this.previewTimer);
    this.segmenter?.flush();
    try { this.source?.disconnect(); this.node?.disconnect(); } catch { /* gone */ }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    await this.queue;
    this.emit('state', 'stopped');
  }
}
