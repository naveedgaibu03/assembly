// The eight main Arabic maqamat used in Quran recitation, as the pitches of
// their scale in cents above the tonic (100 cents = a semitone, so 150 is the
// "three-quarter tone" that gives Arabic music its colour).
//
// Each degree has a weight: the tonic and the first jins (the lower 3–4 notes)
// define a maqam far more than its upper notes, which vary in practice.
// Optional notes (used by many reciters, e.g. the leading tone in Nahawand)
// get a small weight.

const W = [1.0, 0.8, 0.8, 0.7, 0.7, 0.5, 0.5];
const deg = (cents, extra = []) => [...cents.map((c, i) => [c, W[i]]), ...extra.map((c) => [c, 0.25])];

export const MAQAMAT = [
  {
    id: 'bayati', name: 'Bayati', arabic: 'بياتي',
    degrees: deg([0, 150, 300, 500, 700, 800, 1000]),
    feel: 'Calm, warm and grounded. The most common maqam in Quran recitation: many reciters open and close in it.',
  },
  {
    id: 'rast', name: 'Rast', arabic: 'رست',
    degrees: deg([0, 200, 350, 500, 700, 900, 1050], [1000]),
    feel: 'Upright, proud and balanced. Often called the father of the maqamat.',
  },
  {
    id: 'hijaz', name: 'Hijaz', arabic: 'حجاز',
    degrees: deg([0, 100, 400, 500, 700, 800, 1000]),
    feel: 'Deep and longing, with its distinctive wide step. Often heard in ayahs of awe and the hereafter.',
  },
  {
    id: 'saba', name: 'Saba', arabic: 'صبا',
    degrees: deg([0, 150, 300, 400, 700, 800, 1000]),
    feel: 'Tender and sorrowful. Often heard in ayahs of grief, mercy and warning.',
  },
  {
    id: 'nahawand', name: 'Nahawand', arabic: 'نهاوند',
    degrees: deg([0, 200, 300, 500, 700, 800, 1100], [1000]),
    feel: 'Gentle and emotional, close to a Western minor scale.',
  },
  {
    id: 'ajam', name: 'Ajam', arabic: 'عجم',
    degrees: deg([0, 200, 400, 500, 700, 900, 1100]),
    feel: 'Bright and joyful, close to a Western major scale.',
  },
  {
    id: 'kurd', name: 'Kurd', arabic: 'كرد',
    degrees: deg([0, 100, 300, 500, 700, 800, 1000]),
    feel: 'Soft and humble. Like Bayati, but with a half step instead of the three-quarter step.',
  },
  {
    id: 'sikah', name: 'Sikah', arabic: 'سيكاه',
    degrees: deg([0, 150, 350, 550, 700, 850, 1050]),
    feel: 'Smooth, flowing and devotional, resting on a quarter-tone note.',
  },
];

export const BY_ID = Object.fromEntries(MAQAMAT.map((m) => [m.id, m]));

// Steps between the main degrees, e.g. Bayati → ["¾", "¾", "1", ...]
export function steps(maqam) {
  const main = maqam.degrees.filter(([, w]) => w > 0.3).map(([c]) => c).sort((a, b) => a - b);
  main.push(1200);
  const name = (c) => ({ 100: '½', 150: '¾', 200: '1', 250: '1¼', 300: '1½' }[c] ?? String(c / 200));
  return main.slice(1).map((c, i) => name(c - main[i]));
}

// Note names for a pitch given in cents relative to A4 (440 Hz), to the
// nearest quarter tone. Half-flat is written "½♭" (Arabic notation uses a
// special sign that most fonts lack).
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export function noteName(centsFromA4) {
  const q = Math.round((69 + centsFromA4 / 100) * 2) / 2; // MIDI number, in quarter-tone steps
  const name = (n) => `${NAMES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}`;
  if (Number.isInteger(q)) return name(q);
  const upper = name(q + 0.5), lower = name(q - 0.5);
  // Between E and F, or between a natural and an accidental: name it from the natural note.
  return /[♯♭]/.test(upper) || /^[EB]\d/.test(lower)
    ? lower.replace(/(\D+)/, '$1½♯')
    : upper.replace(/(\D+)/, '$1½♭');
}
