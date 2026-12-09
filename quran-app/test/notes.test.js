import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { keyPoints, citedAyahs, pickKeyWords, headingOf } from '../lib/free-notes.js';

for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'OLLAMA', 'OLLAMA_MODEL']) delete process.env[k];
const { createNotesService } = await import('../lib/notes.js');

const TAFSIR = `The Virtue of Ayat Al-Kursi
This is Ayat Al-Kursi, and it is the greatest ayah in the Book of Allah. Imam Ahmad recorded that Ubayy bin Ka'b said: "The Messenger of Allah asked me..." Allah's statement means that He is the Ever-Living, Who never dies, and the Sustainer of all that exists. None can intercede with Him except by His permission, which refers to the Day of Judgement (20:109). His Kursi extends over the heavens and the earth, and guarding them does not tire Him (2:255). Similar is His saying (42:11).`;

const store = {
  get: async () => ({ source: 'Tafsir Ibn Kathir (Abridged)', coversAyahs: ['2:255'], text: TAFSIR }),
  urdu: async () => ({ source: 'Tafsir Ibn Kathir (Urdu)', text: 'یہ آیت الکرسی ہے، قرآن کی سب سے عظیم آیت۔\nاللہ ہمیشہ زندہ ہے اور سب کو قائم رکھنے والا ہے۔' }),
  words: async (s, a, lang) => [
    { arabic: 'ٱللَّهُ', meaning: lang === 'ur' ? 'اللہ' : 'Allah', transliteration: 'allahu' },
    { arabic: 'لَآ', meaning: 'not', transliteration: 'la' },
    { arabic: 'إِلَٰهَ', meaning: 'god', transliteration: 'ilaha' },
    { arabic: 'هُوَ', meaning: 'Him', transliteration: 'huwa' },
    { arabic: 'ٱلۡحَيُّ', meaning: 'the Ever-Living', transliteration: 'al-hayyu' },
    { arabic: 'ٱلۡقَيُّومُ', meaning: 'the Sustainer of all that exists', transliteration: 'al-qayyumu' },
  ],
};
const ayah = { surah: 2, number: 255, surahName: 'Al-Baqarah', surahArabic: 'البقرة', text: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ', en: 'Allah – there is no deity except Him', ur: 'اللہ' };

test('key points keep explanations and leave out narration chains', () => {
  const pts = keyPoints(TAFSIR);
  assert.ok(pts.length >= 2);
  assert.ok(pts.every((p) => !/recorded|said:/.test(p)), pts.join(' | '));
  assert.ok(pts.some((p) => /Ever-Living/.test(p)));
});

test('heading, cited ayahs and key words come from the sources', () => {
  assert.equal(headingOf(TAFSIR), 'The Virtue of Ayat Al-Kursi');
  assert.deepEqual(citedAyahs(TAFSIR, '2:255').map((r) => r.ref), ['20:109', '42:11']);
  const kw = pickKeyWords(await_words());
  assert.ok(kw.length <= 4 && kw.length >= 2);
  assert.ok(!kw.some((w) => w.meaning === 'not' || w.meaning === 'Him'), 'particles are skipped');
});
function await_words() {
  return [{ arabic: 'ٱللَّهُ', meaning: 'Allah' }, { arabic: 'لَآ', meaning: 'not' }, { arabic: 'هُوَ', meaning: 'Him' }, { arabic: 'ٱلۡقَيُّومُ', meaning: 'the Sustainer' }, { arabic: 'ٱلۡحَيُّ', meaning: 'the Ever-Living' }];
}

test('without a key or local AI, free notes are returned (never an error)', async () => {
  const cacheDir = await mkdtemp(path.join(os.tmpdir(), 'noor-notes-'));
  const noOllama = async () => { throw new Error('ECONNREFUSED'); };
  const svc = createNotesService({ cacheDir, tafsirStore: store, fetchImpl: noOllama });
  assert.equal((await svc.engine()).name, 'free');
  const mix = await svc.get(ayah, 'mix');
  assert.equal(mix.kind, 'free');
  assert.match(mix.notes.summary, /آیت الکرسی/);           // Urdu tafsir leads in mixed notes
  assert.ok(mix.notes.points.length >= 2);                  // English key points follow
  assert.equal(mix.notes.title, 'The Virtue of Ayat Al-Kursi');
  assert.ok(mix.notes.related_ayahs.some((r) => r.ref === '20:109'));
  const en = await svc.get(ayah, 'en');
  assert.match(en.notes.summary, /greatest ayah|Ever-Living/);
  const again = await svc.get(ayah, 'en');
  assert.equal(again.cached, true);
});

test('uses a local Ollama model when one is running', async () => {
  const cacheDir = await mkdtemp(path.join(os.tmpdir(), 'noor-notes-'));
  const calls = [];
  const notes = {
    title: 'Allah, the Ever-Living', summary: 's', meaning: 'm', key_words: [{ arabic: 'ٱلۡحَيُّ', transliteration: 'al-hayy', meaning: 'Ever-Living' }],
    context: '', lessons: ['l1'], allah_wants: ['w1'], action_today: 'a', reflection: 'r', reminder: 'rem', related_ayahs: [], source_note: 'Based on Ibn Kathir.',
  };
  const fakeFetch = async (url, opts = {}) => {
    calls.push({ url, body: opts.body && JSON.parse(opts.body) });
    if (url.endsWith('/api/tags')) return { ok: true, json: async () => ({ models: [{ name: 'nomic-embed-text' }, { name: 'llama3.2:3b' }, { name: 'qwen2.5:7b' }] }) };
    return { ok: true, json: async () => ({ message: { content: JSON.stringify(notes) } }) };
  };
  const svc = createNotesService({ cacheDir, tafsirStore: store, fetchImpl: fakeFetch });
  const e = await svc.engine();
  assert.equal(e.name, 'ollama');
  assert.equal(e.model, 'qwen2.5:7b');                      // preferred over llama, embeddings skipped
  const r = await svc.get(ayah, 'en');
  assert.equal(r.kind, 'ai');
  assert.equal(r.engine, 'ollama');
  assert.deepEqual(r.notes.lessons, ['l1']);
  const chat = calls.find((c) => c.url.endsWith('/api/chat'));
  assert.equal(chat.body.model, 'qwen2.5:7b');
  assert.equal(chat.body.format.type, 'object');            // structured output schema sent
  assert.match(chat.body.messages[1].content, /greatest ayah/); // grounded in the tafsir
});

test('falls back to free notes if the local AI fails', async () => {
  const cacheDir = await mkdtemp(path.join(os.tmpdir(), 'noor-notes-'));
  const fakeFetch = async (url) => url.endsWith('/api/tags')
    ? { ok: true, json: async () => ({ models: [{ name: 'qwen2.5:3b' }] }) }
    : { ok: true, json: async () => ({ message: { content: 'not json' } }) };
  const svc = createNotesService({ cacheDir, tafsirStore: store, fetchImpl: fakeFetch });
  const r = await svc.get(ayah, 'en');
  assert.equal(r.kind, 'free');
  assert.ok(r.notice);
});
