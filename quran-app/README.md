# Noor – Quran Companion

Noor listens while you recite, follows you word by word, and shows straight away when a word is wrong, skipped or forgotten. It tests your **hifz** with the text hidden and tells you what to revise each day. It colours the **tajweed** rules so you can see where to make ghunnah and how long to hold each madd. It tells you which **maqam** you or the reciter are in. For any ayah it builds study notes from **Tafsir Ibn Kathir**, with word-by-word meanings. All of it is free: no paid API key is needed.

## Features

**Live recitation checking**
- Every word lights up green as you recite it, against the Uthmani mushaf text.
- A **wrong word** turns red. Hover it to see what you actually said.
- A **skipped or forgotten** word or ayah gets a dashed orange outline.
- **Getting stuck:** pause for a few seconds (adjustable) and the next word appears in a hint bubble. Pause again and the next few words show.
- **Two recognisers:**
  - *Quran model* (recommended): a free speech model trained on Quran recitation. It runs on your own computer, works in every browser, and your voice never leaves your machine. Settings → Recitation checking → *set up* downloads it once (about 110 MB).
  - *Browser speech*: Chrome and Edge's general Arabic recogniser, which works with no download.
- **Strictness:** gentle (beginners), normal, or strict (huffaz, exams).
- **Recite anything:** press *Recite anything* on the home screen and start from any ayah of the Quran. Noor finds the surah and ayah and follows along.
- If you start from a different ayah than the one you picked, the tracker finds your place on its own. The isti'adha and Bismillah are recognised and ignored.
- At the end you get a score, a list of words to review (tap one to jump to it), and a "practise again" button.

**Hifz (memorisation)** (🧠 Test my hifz)
- **Recite a passage:** choose a range, from one ayah to another. The text is hidden, and each word appears only once you recite it.
- **What comes next?** Noor shows a random ayah, and you recite the one after it from memory.
- **Cues:** show nothing (hardest), the first word of each ayah, or only the meaning.
- **Spaced revision:** every ayah you finish is scheduled. If you recite it without a slip, it comes back after 1, 2, 4, 7, 15, 30 and then 60 days. A wrong, skipped or prompted word brings it back sooner. The home screen shows what is due today and a *Revise* button for each passage.
- **Weak spots:** Noor remembers the exact words you keep getting wrong. *⚠ Weak spots* highlights them in the surah, and they clear once you get them right.
- **Progress:** day streak, ayahs memorised, and a progress bar for every surah you are learning.

**Tajweed colours** (🎨)
- Each letter is coloured by the rule that applies when reading continuously and stopping at the end of the ayah (Hafs 'an 'Asim). The rules are worked out from the Uthmani text, so they cover the whole Quran:
  - **Madd lazim, 6 counts:** a madd letter before a shadda or sukun (ٱلضَّآلِّينَ), and the opening letters (الٓمٓ).
  - **Madd muttasil, 4–5 counts:** the madd letter and a hamza in the same word (سَوَآءٌ).
  - **Madd munfasil, 4–5 counts:** a madd at the end of a word, before a hamza at the start of the next (بِمَآ أُنزِلَ).
  - **Madd 'arid lis-sukun and madd leen, 2, 4 or 6 counts:** on the word you stop on (ٱلرَّحِيمِ, خَوۡفِۭ).
  - **Ghunnah:** on a noon or meem with shadda.
  - **Ikhfa** and **ikhfa shafawi.**
  - **Iqlab.**
  - **Idgham with ghunnah** and **idgham shafawi.**
  - **Idgham without ghunnah,** including mutamathilayn and mutajanisayn.
  - **Qalqalah,** sughra and kubra.
  - **Silent letters:** hamzat al-wasl, the lam of al- before a sun letter, and letters marked as not pronounced.
- **Tap any coloured letter** to see the rule's name in English and Arabic, how many counts to hold it, and how to read it. A button plays the reciter reading that ayah.
- **Practise one rule:** tap a rule in the legend and only that rule stays coloured across the surah.

**Study notes for any ayah** (✨ Notes), free
- Shown as a handwritten notebook page: ruled paper, coloured pens, sticky notes and hand-drawn bubbles.
- **Without any AI or key:** the key points of Tafsir Ibn Kathir for the ayah, word-by-word meanings (Arabic → English or Urdu, with transliteration), an Urdu tafsir where one is available, and the other ayahs the tafsir refers to (tap to open).
- **Optional free AI on your computer:** if [Ollama](https://ollama.com) is installed with a model (for example `ollama pull qwen2.5:7b`), Noor uses it to write fuller notes from the Ibn Kathir text: the meaning, the lesson, what Allah asks of us, and things to do today. Nothing is sent anywhere.
- **Optional:** with an Anthropic API key, the notes are written by Claude instead.
- Language: English + Urdu mixed, English only, or Urdu only. The full tafsir is always one tab away.

**Mushaf page view** (📖)
- The 604-page Madani mushaf, page for page as printed (King Fahd Complex layout): continuous text, decorated surah headers, Bismillah, ayah number markers, juz and hizb in the page header, and the page number at the foot.
- Turn pages with the arrows, the ← → keys or a swipe. Jump to any page or juz, or type `page 50` in the search box.
- Tajweed colours, recitation checking and hifz all work on the page: *Recite page*, or *From memory* to hide the page and reveal it as you recite. At the end, *Next page* carries on.
- Tap an ayah number for its meaning, *Listen*, *Recite from here*, *Repeat*, *Notes & tafsir* and *Copy*.

**Listen & repeat** (🔁)
- Choose a range (an ayah, a passage or a whole page), how many times to repeat each ayah (up to 40), and how many times to go through the whole range (or until you stop).
- **Pause for me to repeat:** after each ayah Noor waits as long as the ayah lasted, shows *Your turn – repeat it*, then plays it again. This is the classic way to memorise with a sheikh.
- Speed 0.75×, 1×, 1.25× or 1.5×. The playing ayah is highlighted, and the player bar shows the repeat and round count, with previous, next and pause.

**Listening**
- 23 reciters, including **Yasser Al-Dossari**, Mishary Alafasy, Abdur-Rahman As-Sudais, Maher Al-Muaiqly, Saud Ash-Shuraim, Nasser Al-Qatami, Abu Bakr Ash-Shatri, Saad Al-Ghamdi, Ahmed Al-Ajmi, Fares Abbad, Al-Husary (murattal and mujawwad), Al-Minshawi (murattal and mujawwad) and Abdul Basit (murattal and mujawwad).
- Each reciter has backup audio sources. If one server fails, the next one is tried.
- Ayah by ayah, or the whole surah in sequence. Change the reciter from the surah header.

**Maqam detection** (🎵)
- While you recite, while you listen, or on its own. It covers Bayati, Rast, Hijaz, Saba, Nahawand, Ajam, Kurd and Sikah, and shows the tonic, a confidence label and a chart of the notes you used.

**Reading**
- All 114 surahs, with English (Saheeh International) and/or Urdu translation, and optional transliteration.
- Search by surah name or number, or type `2:255` to jump straight to an ayah.
- Light and dark themes, adjustable Arabic text size, and works on phones.

## Running it

You need Node.js 18 or newer.

```bash
cd quran-app
npm install
npm start
```

Then open **http://localhost:3000**. The microphone only works on `localhost` or over HTTPS.

**For precise checking**, open Settings → Recitation checking → *set up* and download the Quran model. `npm install` installs the model runtime (`onnxruntime-node`) as an optional dependency. If it could not be installed on your system, the app keeps working with the browser's recogniser in Chrome or Edge.

**For fuller AI notes (optional, free):** install Ollama, run `ollama pull qwen2.5:7b`, and restart Noor. The startup log shows which notes engine is in use.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `CACHE_DIR` | `./data/cache` | Tafsir, word meanings and notes cache |
| `DATA_DIR` | `./data` | Where the Quran model is stored |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Local Ollama server |
| `OLLAMA_MODEL` | best installed | Ollama model to use for notes |
| `OLLAMA` | – | Set to `off` to skip Ollama |
| `ANTHROPIC_API_KEY` | – | Optional: notes by Claude |
| `NOTES_MODEL` | `claude-opus-5-5` | Claude model used for notes |
| `ASR_REPO` | `muhdur/tilawi-fastconformer-quran` | Hugging Face repo of the Quran speech model |
| `HF_BASE` | `https://huggingface.co` | Hugging Face mirror |
| `QURAN_API_BASE` | Quran.com API v4 | Tafsir and word-by-word source |
| `TAFSIR_ID_IBN_KATHIR` | `169` | Quran.com tafsir resource id |
| `AUDIO_BASE` | Islamic Network CDN | Recitation audio (first source) |
| `EVERYAYAH_BASE` | `https://everyayah.com/data` | Recitation audio (backup source) |

## How the tracking works

1. Speech is turned into Arabic text a phrase at a time: by the Quran model on the server (`segmenter.js` cuts phrases at pauses, `quran-asr.js` sends them, `lib/asr.js` decodes them), or by the browser (`speech.js`).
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

- **Words and letters, not harakat.** Both recognisers return text without vowel marks. A wrong vowel on the right word (a fatha read as a kasra), or whether you really held a madd for 6 counts or made the ghunnah, cannot be judged from your voice yet. The tajweed colours show you what to do; a teacher still has to listen to how you do it.
- The tajweed colours follow the mushaf signs and the common rules of Hafs by way of ash-Shatibiyyah. Where scholars allow several lengths (munfasil 4–5, 'arid 2/4/6), the card says so.
- The Quran model and its download, the reciter audio servers and the Quran.com tafsir API are third-party services. They were tested here against stand-ins with the same responses, not the live services.
- Chrome and Edge's recogniser sends audio to their speech service. The Quran model does not.
- Notes are a study aid grounded in Tafsir Ibn Kathir, not a fatwa or a substitute for a qualified teacher.

### Next steps

- A recitation model that outputs harakat, for vowel-level checking, and an audio-based check of madd lengths and ghunnah.
- Teacher accounts that assign surahs and see students' revision lists.
- An app for phones that works offline.

## Project layout

```
quran-app/
├── server.js                  HTTP server and API
├── lib/
│   ├── quran.js               Quran text and translations
│   ├── reciters.js            reciters and their audio sources
│   ├── tafsir.js              tafsir, Urdu tafsir and word-by-word meanings (Quran.com API, cached)
│   ├── free-notes.js          notes from the tafsir with no AI
│   ├── notes.js               notes engine: Claude, Ollama or free
│   ├── asr.js                 Quran speech model: download, CTC decoding, transcription
│   └── finder.js              find the ayah from a recited phrase
├── public/
│   ├── index.html, css/, icon.svg
│   └── js/
│       ├── app.js             UI: reader, recite bar, hifz, tajweed, notes drawer, maqam
│       ├── tajweed.js         tajweed rules from the Uthmani text
│       ├── hifz.js            spaced revision, weak words, streaks
│       ├── mushaf-data.js     604-page Madani layout: page, juz and hizb starts
│       ├── maqam/             pitch detection and maqam matching
│       └── recitation/
│           ├── arabic.js      normalisation and similarity
│           ├── aligner.js     word alignment
│           ├── session.js     recitation state, hints, summary
│           ├── speech.js      browser speech recognition
│           ├── segmenter.js   voice activity detection and phrase cutting
│           └── quran-asr.js   microphone → Quran model
└── test/                      unit and whole-Quran tests
```

API: `GET /api/surahs`, `GET /api/surah/:n`, `GET /api/reciters`, `GET /api/audio/:reciter/:surah/:ayah.mp3`, `GET /api/tafsir/:surah/:ayah`, `GET /api/notes/:surah/:ayah?lang=en|ur|mix`, `GET /api/asr/status`, `POST /api/asr/download`, `POST /api/asr/transcribe`, `POST /api/locate`, `GET /api/health`.

## Sources and credits

- Quran text: Uthmani script from [The Noble Qur'an Encyclopedia](https://quranenc.com), via the [`quran-json`](https://github.com/risan/quran-json) package (CC BY-SA 4.0), with Saheeh International English and an Urdu translation.
- Tafsir and word-by-word meanings: Tafsir Ibn Kathir (Abridged) and others, via the [Quran.com API](https://api-docs.quran.com).
- Recitation audio: [Islamic Network CDN](https://alquran.cloud/cdn) and [EveryAyah](https://everyayah.com).
- Quran speech model: [Tilawi FastConformer](https://huggingface.co/muhdur/tilawi-fastconformer-quran) (CC BY 4.0), fine-tuned from NVIDIA's FastConformer.
- Mushaf page, juz and hizb boundaries: [quran-meta](https://github.com/quran-center/quran-meta) (MIT).
- Fonts: Amiri, Noto Nastaliq Urdu and Plus Jakarta Sans (Google Fonts).
