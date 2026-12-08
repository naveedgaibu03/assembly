import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ctcGreedy, readVocab, normalize, createAsr } from '../lib/asr.js';
import { findAyah } from '../lib/finder.js';

// A tiny SentencePiece-style vocabulary; blank is the last id, as in NeMo.
const PIECES = ['<unk>', '▁قل', '▁هو', '▁الله', '▁اح', 'د', '▁الصمد', '▁لم', '▁يلد'];
const BLANK = PIECES.length;
const V = PIECES.length + 1;

// Frames that a CTC model would emit for a sequence of pieces: each piece held
// for 2 frames, blanks between, and a repeated piece split by a blank.
function logitsFor(pieces) {
  const frames = [];
  for (const p of pieces) { const id = PIECES.indexOf(p); frames.push(id, id, BLANK); }
  const data = new Float32Array(frames.length * V).fill(-10);
  frames.forEach((id, t) => { data[t * V + id] = 0; });
  return { data, frames: frames.length };
}

test('greedy CTC decoding joins pieces into words', () => {
  const { data, frames } = logitsFor(['▁قل', '▁هو', '▁الله', '▁اح', 'د']);
  assert.equal(ctcGreedy(data, frames, V, PIECES, BLANK).text, 'قل هو الله احد');
});

test('vocabularies in different shapes are read', () => {
  assert.deepEqual(readVocab({ 0: 'a', 1: 'b' }), ['a', 'b']);
  assert.deepEqual(readVocab({ a: 0, b: 1 }), ['a', 'b']);
  assert.deepEqual(readVocab(['a', 'b']), ['a', 'b']);
  assert.equal(normalize('قُلْ هُوَ ٱللَّهُ أَحَدٌ.'), 'قل هو الله احد');
});

test('model download, load and transcription (fake runtime)', async () => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'noor-asr-'));
  const files = {
    'model.onnx': Buffer.alloc(3000, 1),
    'model.int8.onnx': Buffer.alloc(1000, 2),
    'vocab.json': Buffer.from(JSON.stringify(Object.fromEntries(PIECES.map((p, i) => [i, p])))),
    'README.md': Buffer.from('hi'),
  };
  const fetched = [];
  const fakeFetch = async (url) => {
    fetched.push(url);
    if (url.includes('/api/models/')) {
      return { ok: true, json: async () => ({ siblings: Object.entries(files).map(([rfilename, b]) => ({ rfilename, size: b.length })) }) };
    }
    const name = decodeURIComponent(url.split('/resolve/main/')[1]);
    return { ok: true, status: 200, body: new Response(files[name]).body };
  };
  let created = null;
  const fakeOrt = {
    Tensor: class { constructor(type, data, dims) { Object.assign(this, { type, data, dims }); } },
    InferenceSession: {
      create: async (file) => {
        created = path.basename(file);
        return {
          inputNames: ['audio_signal', 'length'],
          outputNames: ['logprobs'],
          run: async (feeds) => {
            assert.equal(feeds.audio_signal.dims[1], feeds.audio_signal.data.length);
            assert.equal(feeds.length.type, 'int64');
            const { data, frames } = logitsFor(['▁قل', '▁هو', '▁الله', '▁اح', 'د', '▁الله', '▁الصمد']);
            return { logprobs: { dims: [1, frames, V], data } };
          },
        };
      },
    },
  };
  const asr = createAsr({ dataDir, loadOrt: async () => fakeOrt, fetchImpl: fakeFetch });
  let st = await asr.status();
  assert.equal(st.installed, false);
  assert.equal(st.runtime, true);
  await asr.download();
  for (let i = 0; i < 50 && !(st = await asr.status()).ready; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(st.ready, true, st.error);
  assert.equal(created, 'model.int8.onnx');                          // the small quantised model was chosen
  assert.ok(!fetched.some((u) => u.endsWith('README.md')));          // only what is needed
  assert.equal((await readdir(path.join(dataDir, 'models'))).length, 1);

  const r = await asr.transcribe(new Float32Array(16000));
  assert.equal(r.text, 'قل هو الله احد الله الصمد');
  // …and the transcript is placed in the Quran
  const where = findAyah(r.text);
  assert.equal(`${where.surah}:${where.ayah}`, '112:1');
});

test('a missing runtime is reported, not thrown', async () => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'noor-asr-'));
  const asr = createAsr({ dataDir, loadOrt: async () => { throw new Error('Cannot find package onnxruntime-node'); } });
  const st = await asr.status();
  assert.equal(st.runtime, false);
  assert.match(st.runtimeError, /npm install onnxruntime-node/);
  await assert.rejects(asr.transcribe(new Float32Array(16000)), /not installed/);
});

test('finds the ayah from a few recited words anywhere in the Quran', () => {
  assert.equal(findAyah('الله لا اله الا هو الحي القيوم').surah, 2);
  assert.equal(findAyah('والعصر ان الانسان لفي خسر').surah, 103);
  const r = findAyah('فباي الاء ربكما تكذبان');
  assert.equal(r.surah, 55);
  assert.ok(r.alternatives.length >= 5);                              // the refrain recurs
  assert.equal(findAyah('مرحبا كيف حالك اليوم يا صديقي'), null);      // not Quran
});
