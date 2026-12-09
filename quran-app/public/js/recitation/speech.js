// Live Arabic speech recognition via the browser Web Speech API.
// Emits 'interim' (text still being decided), 'final' (settled text),
// 'state' ('listening' | 'stopped') and 'error' ({code, message}).
// Chrome/Edge stop listening after a pause; we restart automatically until
// stop() is called so the reciter can pause between ayahs.

const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

const MESSAGES = {
  'not-allowed': 'Microphone permission was denied. Allow the microphone for this site and try again.',
  'service-not-allowed': 'Speech recognition is blocked in this browser. Try Chrome or Edge.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs an internet connection.',
  'language-not-supported': 'Arabic speech recognition is not available in this browser.',
};

export class SpeechTracker extends EventTarget {
  static get supported() { return Boolean(Recognition); }

  constructor({ lang = 'ar-SA' } = {}) {
    super();
    this.lang = lang;
    this.active = false;
    this.rec = null;
    this.restarts = 0;
  }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  start() {
    if (!Recognition) {
      this.emit('error', { code: 'unsupported', message: 'Live recitation tracking needs Chrome or Edge (desktop or Android).' });
      return;
    }
    this.active = true;
    this.restarts = 0;
    this.spawn();
  }

  spawn() {
    const rec = new Recognition();
    rec.lang = this.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => this.emit('state', 'listening');
    rec.onresult = (event) => {
      this.restarts = 0;
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        const text = r[0].transcript.trim();
        if (!text) continue;
        if (r.isFinal) this.emit('final', text);
        else interim += ' ' + text;
      }
      this.emit('interim', interim.trim());
    };
    rec.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return; // handled by restart
      const fatal = ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(event.error);
      this.emit('error', { code: event.error, message: MESSAGES[event.error] || `Speech recognition error: ${event.error}` });
      if (fatal) this.active = false;
    };
    rec.onend = () => {
      if (this.active && this.restarts < 50) {
        this.restarts++;
        setTimeout(() => this.active && this.spawn(), 150);
      } else {
        this.active = false;
        this.emit('state', 'stopped');
      }
    };
    this.rec = rec;
    try { rec.start(); } catch { /* already started */ }
  }

  stop() {
    this.active = false;
    try { this.rec?.stop(); } catch { /* not running */ }
  }
}
