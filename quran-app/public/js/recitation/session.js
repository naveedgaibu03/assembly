// Recitation session state: which words were recited correctly, which were
// wrong, skipped or prompted, and where the reciter currently is.
// Pure logic – no DOM, no speech API – so it can be unit tested.

import { align, locate, CLOSE_THRESHOLD } from './aligner.js';
import { splitTranscript, similarity } from './arabic.js';

export const STATUS = {
  PENDING: 'pending',
  CORRECT: 'correct',
  CLOSE: 'close',       // recognised as a near match – check pronunciation
  MISTAKE: 'mistake',   // a different word was said
  SKIPPED: 'skipped',   // passed over / forgotten
  HINTED: 'hinted',     // the app had to prompt this word
};

const OPENINGS = [
  ['اعوذ', 'بالله', 'من', 'الشيطان', 'الرجيم'],
  ['بسم', 'الله', 'الرحمن', 'الرحيم'],
];

export class RecitationSession {
  /**
   * @param {Array<{text:string, surah:number, ayah:number}>} words expected words in order
   * @param {number} startIndex word index to start tracking from
   */
  constructor(words, startIndex = 0, { closeThreshold = CLOSE_THRESHOLD } = {}) {
    this.words = words;
    this.close = closeThreshold;    // stricter with a Quran-trained recogniser
    this.expected = words.map((w) => w.text);
    this.status = words.map(() => STATUS.PENDING);
    this.heardFor = words.map(() => null); // what was heard instead (mistakes)
    this.hinted = new Set();
    this.startIndex = startIndex;
    this.pos = startIndex;          // next expected word (committed)
    this.previewPos = startIndex;   // including interim speech
    this.unmatchedRun = [];         // heard words that matched nothing near pos
    this.carry = [];                // trailing unplaced words from last chunk
    this.lastProgressAt = Date.now();
    this.events = [];               // {type, index, heard, at}
    this.opening = { phrase: 0, k: 0 }; // progress through isti'adha / basmala
  }

  /**
   * Before the first ayah word, reciters usually say the isti'adha and the
   * basmala. Drop those words (also when split across chunks) unless they are
   * the expected text itself, e.g. Al-Fatiha 1:1.
   */
  stripOpening(heard) {
    if (this.pos !== this.startIndex) return heard;
    let i = 0;
    while (i < heard.length && this.opening.phrase < OPENINGS.length) {
      const phrase = OPENINGS[this.opening.phrase];
      if (this.opening.k === 0 && similarity(this.expected[this.pos], phrase[0]) >= 0.75) {
        this.opening = { phrase: this.opening.phrase + 1, k: 0 }; // it is the ayah itself
        continue;
      }
      if (similarity(phrase[this.opening.k], heard[i]) >= 0.75) {
        i++;
        this.opening.k++;
        if (this.opening.k === phrase.length) this.opening = { phrase: this.opening.phrase + 1, k: 0 };
      } else if (this.opening.k === 0) {
        this.opening = { phrase: this.opening.phrase + 1, k: 0 }; // try the next phrase
      } else {
        break; // partial phrase followed by something else: stop stripping
      }
    }
    return heard.slice(i);
  }

  get finished() { return this.pos >= this.words.length; }

  /** Commit a final chunk of recognised speech. Returns the alignment ops applied. */
  commit(transcript, now = Date.now()) {
    const fresh = splitTranscript(transcript);
    if (!fresh.length) return [];
    // Words left unplaced at the end of the previous chunk (a possible wrong
    // word whose meaning only becomes clear once the next word is heard).
    const heard = this.stripOpening([...this.carry, ...fresh]);
    this.carry = [];
    if (!heard.length) return [];
    let r = align(this.expected, this.pos, heard, { close: this.close });
    let matched = r.ops.filter((o) => o.type === 'match' || o.type === 'close').length;

    // Nothing lined up near the current position: the reciter may have jumped
    // (or started elsewhere). Try to relocate using recent unmatched words.
    if (matched === 0) {
      this.unmatchedRun.push(...heard);
      if (this.unmatchedRun.length > 12) this.unmatchedRun = this.unmatchedRun.slice(-12);
      const found = locate(this.expected, this.unmatchedRun.slice(-6));
      if (found && Math.abs(found.start - this.pos) > 0) {
        this.events.push({ type: 'jump', from: this.pos, to: found.start, at: now });
        this.pos = found.start;
        r = align(this.expected, this.pos, this.unmatchedRun.slice(-6), { lookahead: 4, close: this.close });
        matched = r.ops.filter((o) => o.type === 'match' || o.type === 'close').length;
        this.unmatchedRun = [];
      } else {
        return [];
      }
    } else {
      this.unmatchedRun = [];
      // Hold back trailing extra words (at most 2) for the next chunk.
      let k = r.ops.length;
      while (k > 0 && r.ops[k - 1].type === 'ins') k--;
      const tail = r.ops.slice(k).map((o) => o.h);
      if (tail.length && tail.length <= 2) {
        this.carry = tail;
        r = { ...r, ops: r.ops.slice(0, k) };
      }
    }

    for (const op of r.ops) this.apply(op, now);
    if (r.endPos > this.pos) {
      this.pos = r.endPos;
      this.lastProgressAt = now;
    }
    this.previewPos = this.pos;
    return r.ops;
  }

  apply(op, now) {
    if (op.e == null) return; // extra heard word: repetition or noise, ignored
    const i = op.e;
    if (this.hinted.has(i) && (op.type === 'match' || op.type === 'close')) {
      this.status[i] = STATUS.HINTED;
      return;
    }
    switch (op.type) {
      case 'match':
        this.status[i] = STATUS.CORRECT; break;
      case 'close':
        this.status[i] = STATUS.CLOSE;
        this.heardFor[i] = op.h;
        this.events.push({ type: 'close', index: i, heard: op.h, at: now });
        break;
      case 'sub':
        this.status[i] = STATUS.MISTAKE;
        this.heardFor[i] = op.h;
        this.events.push({ type: 'mistake', index: i, heard: op.h, at: now });
        break;
      case 'del':
        this.status[i] = this.hinted.has(i) ? STATUS.HINTED : STATUS.SKIPPED;
        this.events.push({ type: 'skipped', index: i, at: now });
        break;
    }
  }

  /**
   * End of recitation: decide about words still held back. A held word that
   * resembles the next expected word is reported as a mistake on that word;
   * anything else is treated as noise.
   */
  flush(now = Date.now()) {
    const carry = this.carry;
    this.carry = [];
    if (!carry.length || this.finished) return;
    const sim = similarity(this.expected[this.pos], carry[0]);
    if (sim >= 0.4) {
      this.apply({ type: sim >= this.close ? 'close' : 'sub', e: this.pos, h: carry[0], sim }, now);
      this.pos += 1;
    }
  }

  /** Preview interim (not yet final) speech without committing it. */
  preview(transcript) {
    const heard = splitTranscript(transcript);
    if (!heard.length) { this.previewPos = this.pos; return []; }
    const r = align(this.expected, this.pos, heard, { close: this.close });
    const matched = r.ops.filter((o) => o.type === 'match' || o.type === 'close').length;
    this.previewPos = matched ? r.endPos : this.pos;
    return r.ops;
  }

  /** Reveal the next word because the reciter got stuck. */
  hint(now = Date.now()) {
    if (this.finished) return null;
    const i = this.pos;
    if (!this.hinted.has(i)) {
      this.hinted.add(i);
      this.events.push({ type: 'hint', index: i, at: now });
    }
    this.lastProgressAt = now; // restart the stuck timer
    return i;
  }

  /** Seconds since the reciter last moved forward. */
  idleSeconds(now = Date.now()) { return (now - this.lastProgressAt) / 1000; }

  summary() {
    const range = this.status.slice(this.startIndex, Math.max(this.pos, this.startIndex));
    const count = (s) => range.filter((x) => x === s).length;
    const total = range.length;
    const correct = count(STATUS.CORRECT);
    const close = count(STATUS.CLOSE);
    const mistakes = count(STATUS.MISTAKE);
    const skipped = count(STATUS.SKIPPED);
    const hinted = count(STATUS.HINTED);
    const accuracy = total ? Math.round(((correct + close * 0.5) / total) * 100) : 0;
    const issues = [];
    for (let i = this.startIndex; i < this.pos; i++) {
      const s = this.status[i];
      if (s === STATUS.MISTAKE || s === STATUS.SKIPPED || s === STATUS.HINTED || s === STATUS.CLOSE) {
        issues.push({ index: i, status: s, word: this.words[i].text, heard: this.heardFor[i], surah: this.words[i].surah, ayah: this.words[i].ayah });
      }
    }
    return { total, correct, close, mistakes, skipped, hinted, accuracy, issues };
  }
}
