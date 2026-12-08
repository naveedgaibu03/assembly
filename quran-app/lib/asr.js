// Quran speech recognition on this computer, free and private.
//
// Uses an open speech model trained on Quran recitation: Tilawi's FastConformer
// (fine-tuned from NVIDIA's Arabic FastConformer, CC-BY-4.0), published on
// Hugging Face as muhdur/tilawi-fastconformer-quran. It is downloaded once
// (about 110 MB) and run with onnxruntime-node. Unlike the browser's general
// Arabic recogniser it has learnt how the Quran is recited, so it writes down
// what the reciter actually said – including wrong words – far more reliably.
//
// The model takes 16 kHz mono audio and returns, for every 40 ms frame, a
// probability for each of its text pieces; greedy CTC decoding turns those
// into text. It transcribes the reciter only; the Quran text is never
// generated, just compared against.

import { mkdir, readFile, rename, stat, readdir, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const HF = (process.env.HF_BASE || 'https://huggingface.co').replace(/\/$/, '');
export const REPO = process.env.ASR_REPO || 'muhdur/tilawi-fastconformer-quran';
const WORD_START = '▁'; // SentencePiece word marker

// ----------------------------------------------------------------- decoding

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي' };
export const normalize = (t) => String(t).replace(/﻿/g, '').replace(DIACRITICS, '').replace(/[أإآٱةى]/g, (c) => FOLD[c]).replace(/[.,،؛:!?؟"']/g, ' ').split(/\s+/).filter(Boolean).join(' ');

/**
 * Greedy CTC: best piece per frame, merge repeats, drop blanks, join pieces.
 * @param {Float32Array} logits  row-major [frames, vocab]
 */
export function ctcGreedy(logits, frames, vocabSize, vocab, blank) {
  const ids = [];
  let prev = -1;
  for (let t = 0; t < frames; t++) {
    const o = t * vocabSize;
    let best = 0, bv = logits[o];
    for (let v = 1; v < vocabSize; v++) if (logits[o + v] > bv) { bv = logits[o + v]; best = v; }
    if (best !== prev && best !== blank) ids.push(best);
    prev = best;
  }
  const text = ids.map((id) => vocab[id] ?? '').filter((p) => p && p !== '<unk>' && p !== '<blank>' && p !== '<pad>').join('').replaceAll(WORD_START, ' ');
  return { ids, text: normalize(text) };
}

// vocab.json may be {id: piece}, {piece: id} or [piece, ...]
export function readVocab(json) {
  if (Array.isArray(json)) return json;
  const out = [];
  const entries = Object.entries(json);
  const idKeys = entries.every(([k]) => /^\d+$/.test(k));
  for (const [k, v] of entries) idKeys ? (out[Number(k)] = v) : (out[Number(v)] = k);
  return out;
}

// ----------------------------------------------------------------- service

export function createAsr({ dataDir, loadOrt = () => import('onnxruntime-node'), fetchImpl = fetch } = {}) {
  const dir = path.join(dataDir, 'models', REPO.replace('/', '__'));
  const state = { downloading: false, progress: null, error: null, ready: false, loading: false, files: null };
  let ort = null, session = null, vocab = null, ortError = null;
  let queue = Promise.resolve();

  async function runtimeAvailable() {
    if (ort) return true;
    if (ortError) return false;
    try { ort = await loadOrt(); ort = ort.default?.InferenceSession ? ort.default : ort; return true; } catch (err) { ortError = err; return false; }
  }

  async function installedFiles() {
    try {
      const names = await readdir(dir);
      const model = names.filter((n) => n.endsWith('.onnx')).sort()[0];
      const vocabFile = names.find((n) => n === 'vocab.json') || names.find((n) => /vocab|tokens\.txt/.test(n) && !/ctc/.test(n));
      return model && vocabFile ? { model, vocab: vocabFile } : null;
    } catch { return null; }
  }

  async function status() {
    const files = await installedFiles();
    return {
      runtime: await runtimeAvailable(),
      runtimeError: ortError ? 'The speech runtime (onnxruntime-node) is not installed. In the quran-app folder run: npm install onnxruntime-node' : null,
      installed: !!files,
      ready: state.ready,
      loading: state.loading,
      downloading: state.downloading,
      progress: state.progress,
      error: state.error,
      repo: REPO,
    };
  }

  // Pick the files to fetch from the repository listing: one ONNX model (the
  // smallest, i.e. a quantised one if offered, plus its external weights) and
  // the vocabulary.
  function chooseFiles(siblings) {
    const names = siblings.map((s) => ({ name: s.rfilename, size: s.size ?? s.lfs?.size ?? 0 }));
    const onnx = names.filter((f) => f.name.endsWith('.onnx') && !f.name.includes('/')).sort((a, b) => (a.size || 1e12) - (b.size || 1e12));
    if (!onnx.length) throw new Error('No ONNX model found in the model repository.');
    const model = onnx.find((f) => /int8|quant/i.test(f.name)) || onnx[0];
    const extra = names.filter((f) => f.name.startsWith(`${model.name}.`) || f.name === `${model.name.replace(/\.onnx$/, '')}.data`);
    const vocabFile = names.find((f) => f.name === 'vocab.json') || names.find((f) => /^(tokens\.txt|tokenizer\.json)$/.test(f.name));
    if (!vocabFile) throw new Error('No vocabulary file found in the model repository.');
    return [model, ...extra, vocabFile];
  }

  async function download() {
    if (state.downloading) return status();
    state.downloading = true;
    state.error = null;
    state.progress = { done: 0, total: 0, file: '' };
    (async () => {
      try {
        const listing = await fetchImpl(`${HF}/api/models/${REPO}?blobs=true`, { signal: AbortSignal.timeout(20000) });
        if (!listing.ok) throw new Error(`Hugging Face returned ${listing.status}`);
        const files = chooseFiles((await listing.json()).siblings || []);
        state.progress.total = files.reduce((a, f) => a + (f.size || 0), 0);
        await mkdir(dir, { recursive: true });
        for (const f of files) {
          state.progress.file = f.name;
          const target = path.join(dir, path.basename(f.name));
          try { if ((await stat(target)).size === f.size && f.size) { state.progress.done += f.size; continue; } } catch { /* fetch it */ }
          const r = await fetchImpl(`${HF}/${REPO}/resolve/main/${encodeURIComponent(f.name)}`, { signal: AbortSignal.timeout(30 * 60 * 1000) });
          if (!r.ok || !r.body) throw new Error(`Download of ${f.name} failed (${r.status})`);
          const body = Readable.fromWeb(r.body);
          body.on('data', (chunk) => { state.progress.done += chunk.length; });
          await pipeline(body, createWriteStream(`${target}.part`));
          await rename(`${target}.part`, target);
        }
        state.downloading = false;
        await load();
      } catch (err) {
        state.error = err.message;
        state.downloading = false;
      }
    })();
    return status();
  }

  async function remove() {
    session = null; vocab = null; state.ready = false;
    await rm(dir, { recursive: true, force: true });
    return status();
  }

  async function load() {
    if (state.ready) return true;
    const files = await installedFiles();
    if (!files || !(await runtimeAvailable())) return false;
    state.loading = true;
    try {
      const raw = await readFile(path.join(dir, files.vocab), 'utf8');
      vocab = files.vocab.endsWith('.txt') ? raw.split('\n').map((l) => l.split(/\s+/)[0]) : readVocab(JSON.parse(raw));
      session = await ort.InferenceSession.create(path.join(dir, files.model), {
        intraOpNumThreads: Math.max(1, Math.min(4, os.cpus().length - 1)),
        graphOptimizationLevel: 'all',
      });
      state.ready = true;
      state.error = null;
      return true;
    } catch (err) {
      state.error = `The speech model could not be loaded: ${err.message}`;
      return false;
    } finally {
      state.loading = false;
    }
  }

  async function infer(pcm) {
    const inputs = session.inputNames;
    const audioName = inputs.find((n) => /audio|signal|input|wav/i.test(n)) || inputs[0];
    const lenName = inputs.find((n) => /len/i.test(n));
    const feeds = { [audioName]: new ort.Tensor('float32', pcm, [1, pcm.length]) };
    if (lenName) feeds[lenName] = new ort.Tensor('int64', BigInt64Array.from([BigInt(pcm.length)]), [1]);
    const out = await session.run(feeds);
    const t = out[session.outputNames.find((n) => out[n]?.dims?.length === 3) || session.outputNames[0]];
    const [, frames, vocabSize] = t.dims;
    // NeMo CTC models put the blank after the last text piece.
    const blank = Number(process.env.ASR_BLANK_ID ?? (vocab.indexOf('<blank>') >= 0 ? vocab.indexOf('<blank>') : vocabSize - 1));
    return ctcGreedy(t.data, frames, vocabSize, vocab, blank);
  }

  // One recognition at a time, so a slow computer is never overloaded.
  function transcribe(pcm) {
    const job = queue.then(async () => {
      if (!(await load())) {
        const err = new Error('The Quran speech model is not installed yet.');
        err.status = 409;
        throw err;
      }
      const t0 = Date.now();
      const r = await infer(pcm);
      return { text: r.text, ms: Date.now() - t0, seconds: +(pcm.length / 16000).toFixed(2) };
    });
    queue = job.catch(() => {});
    return job;
  }

  return { status, download, remove, load, transcribe };
}
