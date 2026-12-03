# Noor – AI Quran Companion

Noor listens while you recite, follows you word by word, and shows straight away when a word is wrong, skipped or forgotten. It also tells you which **maqam** you (or the reciter you are listening to) are reciting in. For any ayah it builds colourful study notes from classical tafsir: what the ayah says, its key words, the lesson (sabaq), and what Allah asks of us.

## Features

**Live recitation tracking**
- Every word lights up green as you recite it, against the Uthmani mushaf text.
- A **wrong word** turns red. Hover it to see what you actually said.
- A **skipped or forgotten** word or ayah gets a dashed orange outline.
- **Getting stuck:** pause for a few seconds (adjustable) and the next word appears in a hint bubble. Pause again and the next few words show.
- **Hifz mode** hides the text and reveals each word only once you have recited it. Use it for memorisation.
- If you start from a different ayah than the one you picked, the tracker finds your place on its own.
- The isti'adha and Bismillah before a surah are recognised and ignored.
- At the end you get a score, a list of words to review (tap one to jump to it), and a "practise again" button. Past sessions are kept on the home screen.

**Maqam detection** (🎵)
- **While you recite:** a chip in the recite bar shows your maqam and its tonic, e.g. *Saba on E3*, and the end-of-session summary records it.
- **While you listen:** a pill at the bottom shows the reciter's maqam, e.g. *Mishary Alafasy · Hijaz on C3*.
- **On its own:** the 🎵 button at the top opens the detector. Recite, or play any recitation near the microphone. This works in every modern browser, including ones without speech recognition.
- Covers the eight main maqamat: Bayati, Rast, Hijaz, Saba, Nahawand, Ajam, Kurd and Sikah. Tap a result to see the maqam in Arabic, its character, its steps (¾ ¾ 1 …), a chart of the notes you actually used against the maqam's scale with a live dot for the note you are singing now, and how strongly the other maqamat match.
- A first estimate comes after about 8 seconds of voice, with a confidence label: *unsure*, *fairly sure* or *confident*. Older notes fade out over about a minute, so a change of maqam is picked up.
- It can be switched off in Settings.

**Study notes for any ayah** (✨ Notes)
- Shown as a handwritten notebook page: ruled paper with spiral rings, coloured pens, sticky notes, hand-drawn bubbles around key words, and a highlighted reminder at the end.
- On the page: the ayah and its Urdu translation on a sticky note, the English translation, what the ayah says and its meaning, key words (Arabic → meaning), the central message, the lesson (*This ayah teaches us*), background, a *What Allah wants from us* checklist, *Do this today*, *Think about it*, a closing reminder, and related ayahs (tap to open).
- Language: **English + Urdu mixed** (explanations in Urdu, lessons and action points in English, like a bilingual student's notebook), English only, or Urdu only.
- They are written by Claude **from the text of Tafsir Ibn Kathir**, which is sent with every request. The prompt forbids inventing hadith, narrations or occasions of revelation, and asks the model to leave a field empty rather than guess. The full tafsir is always one tab away so you can check it.
- Each ayah's notes are generated once, then cached on disk.

**Reading**
- All 114 surahs, with English (Saheeh International) and/or Urdu translation and optional transliteration.
- Ayah-by-ayah audio (Alafasy, Husary, Minshawi, Sudais), or the whole surah in sequence.
- Search by surah name or number, or type `2:255` to jump straight to an ayah.
- Light and dark themes, adjustable Arabic text size, and works on phones.

## Running it

Requirements: Node.js 18 or newer.

```bash
cd quran-app
npm install
```

```bash
export ANTHROPIC_API_KEY=sk-ant-...   # needed for the AI notes only
```

```bash
npm start
```

Then open **http://localhost:3000 in Google Chrome or Microsoft Edge**. Live recitation tracking uses the browser's Arabic speech recognition, which those browsers provide on desktop and Android. The microphone only works on `localhost` or over HTTPS.

Without an API key everything else still works: reading, audio, recitation tracking and the full tafsir. Only the AI notes are switched off.

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | – | Enables AI notes |
| `NOTES_MODEL` | `claude-opus-5-5` | Model used for notes |
| `PORT` | `3000` | HTTP port |
| `CACHE_DIR` | `./data/cache` | Where tafsir and notes are cached |
| `TAFSIR_ID_IBN_KATHIR` | `169` | Quran.com tafsir resource id |
| `AUDIO_BASE` | Islamic Network CDN | Where recitation audio is fetched from |

## How the tracking works

1. The browser turns speech into Arabic text, a phrase at a time (`public/js/recitation/speech.js`).
2. Both that text and the mushaf words are normalised (`arabic.js`). Diacritics and Quranic marks are removed, and hamza, alef, ya and ta-marbuta forms are unified. A "skeleton" form without long vowels absorbs Uthmani spelling differences, so ٱلۡعَٰلَمِينَ matches العالمين and صِرَٰطَ matches صراط.
3. A dynamic-programming alignment (`aligner.js`) places each heard word as a match, a wrong word, or an extra word (a repetition or noise). Mushaf words it passes over are skipped. Words not reached yet stay pending, so nothing is marked wrong just because you haven't said it.
4. `session.js` keeps the state: it commits settled phrases, previews words still being recognised, holds an uncertain last word until the next phrase gives context, detects pauses for hints, and relocates you if you jump.

## How maqam detection works

The audio comes from the microphone, or from the reciter's audio element, through the Web Audio API. Reciter audio is relayed by the Noor server (`/api/audio/…`), so the browser treats it as same-origin and allows it to be analysed.

1. **Pitch** (`maqam/pitch.js`): every 30 ms the YIN algorithm finds the fundamental frequency of the voice. Silence, consonants and noise are rejected.
2. **Notes used** (`maqam/analyzer.js`): only steadily held notes count, not glides between notes. They go into a one-octave histogram with 5-cent resolution, fine enough to tell a three-quarter tone (Bayati, 150 cents) from a semitone (Kurd, 100 cents).
3. **Qarar**: the note each phrase comes to rest on is remembered. Reciters return to the maqam's tonic at the end of most phrases, which is how maqamat that share the same notes are told apart (for example Rast on C and Sikah on E½♭).
4. **Matching**: every likely tonic is tried against the scale of every maqam (`maqam/templates.js`). The tonic and the first jins weigh most. The best fit, weighted by the tonic evidence, wins. The confidence comes from how clearly it beats the next maqam.

### Maqam accuracy (synthetic tests)

`npm test` also generates synthetic recitation in all eight maqamat with random tonics (95–245 Hz) and realistic imperfections: notes off-pitch by ±12 cents on average, vibrato, glides, quick ornaments and pitch-detector outliers.

| Listening time | Correct maqam |
|---|---|
| 8 s | about 70% |
| 15 s | about 85% |
| 30 s | about 94% |
| 60 s | about 96% |

When the result says *confident*, it was right about 96% of the time. When the maqam was right, the tonic was right 97–100% of the time. In a real browser (headless Chromium), synthesised audio played through the reciter player and through a fake microphone was detected correctly: Hijaz on C3 and Saba on E3.

**Limits:** these are synthetic voices, and no real recitation could be tested here. Real recitation is harder. Reciters modulate between maqamat, ornament heavily, and the room, echo and microphone all affect the pitch. Treat the result as a helpful guide, not a teacher's judgement. The hardest cases are maqamat with the same notes and different tonics (Nahawand/Hijaz, Ajam/Kurd, Rast/Sikah) when phrases rarely end on the tonic. Less common maqamat (Huzam, Nawa Athar and others) are not covered yet and will show as the closest of the eight.

### Measured accuracy (recitation tracking)

`npm test` runs the tracker over the whole Quran (77,429 words), feeding it recogniser-style undiacritised text:

| Check | Result |
|---|---|
| Flawless recitation of all 114 surahs | 0 false flags |
| Randomly injected wrong words (3%) | 95.6% caught as wrong |
| Randomly injected skipped words (3%) | 95.5% caught as skipped |
| Correct words wrongly flagged | 0.01% |

Of the injected wrong words that are not caught as "wrong", nearly all are still flagged (as "skipped"), so the reciter still sees the spot.

### Limitations

- **This measures the matching logic, not real voices.** In real use the result also depends on how well the browser recognises your recitation, your microphone and background noise. Recognisers are trained mostly on everyday speech, so slow, melodic tajweed can sometimes be misheard. A word that is misheard but close to the right one is shown amber ("check") rather than red.
- **Word level, not harakat or tajweed level.** The browser's recogniser returns words without vowel marks, so a wrong vowel on the right word (for example a fatha read as a kasra) or a tajweed rule (madd, ghunnah, qalqalah) cannot be judged. That needs a speech model trained on Quran recitation. The tracker is built so a different recogniser can be plugged in (`speech.js` emits plain text phrases) – see *Next steps*.
- Chrome and Edge send the audio to their speech service to be transcribed.
- AI notes are a study aid grounded in Tafsir Ibn Kathir, not a fatwa or a substitute for a qualified teacher.

### Next steps

- Plug in a Quran-specific speech model, such as an open Whisper model fine-tuned on Quran recitation, running on the server. That would give harakat-level checks, work in every browser, and keep audio private.
- Teacher accounts that assign surahs and see students' review lists.
- Spaced-repetition review of the words a reciter gets wrong most often.

## Project layout

```
quran-app/
├── server.js                  HTTP server and API
├── lib/
│   ├── quran.js               Quran text and translations
│   ├── tafsir.js              Tafsir fetch and cache (Quran.com API)
│   └── notes.js               AI notes (Claude, structured output, grounded in tafsir)
├── public/
│   ├── index.html, css/, icon.svg
│   └── js/
│       ├── app.js             UI: reader, recite bar, hints, notes drawer, maqam, summary
│       ├── maqam/
│       │   ├── templates.js   the eight maqamat (scales in cents, character)
│       │   ├── pitch.js       YIN pitch detection
│       │   ├── analyzer.js    note histogram, qarar, maqam matching
│       │   ├── live.js        microphone / audio-element listener (Web Audio)
│       │   └── ui.js          maqam panel and pitch chart
│       └── recitation/
│           ├── arabic.js      normalisation and similarity
│           ├── aligner.js     word alignment
│           ├── session.js     recitation state, hints, summary
│           └── speech.js      browser speech recognition
└── test/                      unit and whole-Quran tests
```

API: `GET /api/audio/:reciter/:n.mp3` (audio relay), `GET /api/surahs`, `GET /api/surah/:n`, `GET /api/tafsir/:surah/:ayah`, `GET /api/notes/:surah/:ayah?lang=en|ur`, `GET /api/health`.

## Sources and credits

- Quran text: Uthmani script from [The Noble Qur'an Encyclopedia](https://quranenc.com), via the [`quran-json`](https://github.com/risan/quran-json) package (CC BY-SA 4.0), with Saheeh International English and an Urdu translation.
- Tafsir: Tafsir Ibn Kathir (Abridged), via the [Quran.com API](https://api-docs.quran.com).
- Recitation audio: [Islamic Network CDN](https://alquran.cloud/cdn).
- Fonts: Amiri, Noto Nastaliq Urdu and Plus Jakarta Sans (Google Fonts).
