// AI study notes for an ayah, written by Claude and grounded in classical
// tafsir. Notes are cached on disk so each ayah is generated once per language.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const MODEL = process.env.NOTES_MODEL || 'claude-opus-5-5';

export const NotesSchema = z.object({
  title: z.string().describe('The central message of the ayah as one short catchy line (3-8 words), e.g. "Sovereignty belongs to Allah alone"'),
  summary: z.string().describe('What the ayah is saying, in 2-3 simple sentences'),
  meaning: z.string().describe('A clear explanation of the meaning, drawing on the tafsir, one short paragraph'),
  key_words: z.array(z.object({
    arabic: z.string().describe('The word exactly as it appears in the ayah'),
    transliteration: z.string(),
    meaning: z.string().describe('Meaning and the nuance it carries in this ayah, in one short line'),
  })).describe('2-4 important words from the ayah, the most important first'),
  context: z.string().describe('Background or occasion of revelation, only as reported in the provided tafsir. Empty string if the tafsir reports none.'),
  lessons: z.array(z.string()).describe('2-4 lessons (sabaq) to take from this ayah'),
  allah_wants: z.array(z.string()).describe('2-4 things this ayah asks of the believer: beliefs, actions or attitudes'),
  action_today: z.string().describe('One small, concrete thing to do today in light of this ayah'),
  reflection: z.string().describe('One question for personal reflection'),
  reminder: z.string().describe('One closing sentence to remember the ayah by, e.g. "It is a reminder that we will all be held accountable one day."'),
  related_ayahs: z.array(z.object({
    ref: z.string().describe('surah:ayah, e.g. 2:255'),
    why: z.string(),
  })).describe('0-3 closely related ayahs, only ones you are certain of'),
  source_note: z.string().describe('One sentence on what the notes are based on, naming the tafsir used'),
});

const LANG = {
  en: 'English. Write every field in simple English.',
  ur: 'Urdu. Write every field in Urdu script (key word "arabic" stays Arabic, "transliteration" stays Latin).',
  mix: 'mixed English and Urdu, like a bilingual student\'s notebook. Write "title", "summary", "meaning" and "context" in Urdu script. Write "lessons", "allah_wants", "action_today", "reflection", "reminder", the key word meanings, the related-ayah reasons and "source_note" in simple English.',
};

const SYSTEM = `You prepare study notes on ayahs of the Holy Qur'an for a Quran-learning app. Readers are ordinary Muslims of all ages who want to understand and act on what they recite.

Accuracy matters more than anything else:
- Base the notes on the classical tafsir text supplied with each request. Where the tafsir explains something, follow it; do not add interpretations it does not support.
- Never invent hadith, narrations, chains, names, dates or occasions of revelation. Mention a hadith or report only if it appears in the supplied tafsir, and attribute it as the tafsir does.
- If the supplied tafsir is missing or does not cover a point, keep to what the ayah and its translation plainly say, leave "context" empty, and say so in "source_note".
- "related_ayahs" must contain only references you are certain of, with the correct surah:ayah numbers; an empty list is better than a doubtful one.
- Do not issue rulings (fatwas). Where scholars differ, say briefly that there are views and give the mainstream one from the tafsir.
- Quote the Arabic of key words exactly as they appear in the given ayah text.

Style: these are handwritten-style study notes, so keep them short and easy to read. Use simple words and short sentences: a phrase or one sentence per list item, two or three sentences at most for "summary", "meaning" and "context". Tone: warm and respectful, the way a kind teacher explains to students. Write "Allah" (not "God"), and use ﷺ after the Prophet's name.`;

export function createNotesService({ cacheDir, tafsirStore, client }) {
  const enabled = Boolean(client) || Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_BASE_URL);
  const anthropic = client || (enabled ? new Anthropic() : null);
  const inflight = new Map();

  async function generate(ayah, lang) {
    let tafsir = null;
    try {
      tafsir = await tafsirStore.get('ibn-kathir', ayah.surah, ayah.number);
    } catch (err) {
      console.warn(`tafsir unavailable for ${ayah.surah}:${ayah.number}: ${err.message}`);
    }

    const prompt = [
      `Surah ${ayah.surahName} (${ayah.surahArabic}), ayah ${ayah.surah}:${ayah.number}`,
      '',
      '<ayah_arabic>', ayah.text, '</ayah_arabic>',
      '<translation_en source="Saheeh International">', ayah.en, '</translation_en>',
      '<translation_ur>', ayah.ur, '</translation_ur>',
      tafsir?.text
        ? `<tafsir source="${tafsir.source}"${tafsir.coversAyahs.length > 1 ? ` covers="${tafsir.coversAyahs.join(', ')}"` : ''}>\n${tafsir.text}\n</tafsir>`
        : '<tafsir>Not available for this request.</tafsir>',
      '',
      `Write the study notes for ayah ${ayah.surah}:${ayah.number}. Language: ${LANG[lang]} If the tafsir covers several ayahs, focus on this one.`,
    ].join('\n');

    const response = await anthropic.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: 'medium', format: betaZodOutputFormat(NotesSchema) },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') throw new Error('The notes request was declined. Please try again.');
    if (response.stop_reason === 'max_tokens') throw new Error('The notes were cut off. Please try again.');
    if (!response.parsed_output) throw new Error('Could not read the notes response.');

    return {
      surah: ayah.surah,
      ayah: ayah.number,
      lang,
      notes: response.parsed_output,
      tafsir: tafsir?.text ? { source: tafsir.source, coversAyahs: tafsir.coversAyahs } : null,
      generatedAt: new Date().toISOString(),
    };
  }

  async function get(ayah, lang = 'mix') {
    if (!LANG[lang]) lang = 'en';
    const file = path.join(cacheDir, 'notes', lang, `${ayah.surah}_${ayah.number}.json`);
    try {
      return { ...JSON.parse(await readFile(file, 'utf8')), cached: true };
    } catch { /* not cached */ }
    if (!anthropic) {
      const err = new Error('AI notes are not configured. Set ANTHROPIC_API_KEY and restart the server.');
      err.status = 503;
      throw err;
    }
    const key = `${lang}/${ayah.surah}_${ayah.number}`;
    if (!inflight.has(key)) {
      inflight.set(key, (async () => {
        try {
          const result = await generate(ayah, lang);
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, JSON.stringify(result, null, 2));
          return result;
        } finally {
          inflight.delete(key);
        }
      })());
    }
    return inflight.get(key);
  }

  return { get, enabled: Boolean(anthropic) };
}
