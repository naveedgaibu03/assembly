// Reciters and where their ayah-by-ayah audio lives.
//
// Each reciter has a list of candidate sources, tried in order until one
// answers; the one that works is remembered. Two public archives are used:
//   islamic  – cdn.islamic.network (AlQuran Cloud), files numbered 1–6236
//   everyayah – everyayah.com, files named SSSAAA.mp3
// Bitrates differ between reciters, so several are listed.

const ISLAMIC = process.env.AUDIO_BASE || 'https://cdn.islamic.network/quran/audio';
const EVERYAYAH = process.env.EVERYAYAH_BASE || 'https://everyayah.com/data';

const islamic = (id, rates = [128, 64, 192]) => rates.map((r) => ({ kind: 'islamic', path: `${r}/${id}` }));
const everyayah = (...folders) => folders.map((f) => ({ kind: 'everyayah', path: f }));

export const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', arabic: 'مشاري راشد العفاسي', sources: [...islamic('ar.alafasy'), ...everyayah('Alafasy_128kbps')] },
  { id: 'yasser-dossari', name: 'Yasser Al-Dossari', arabic: 'ياسر الدوسري', sources: everyayah('Yasser_Ad-Dussary_128kbps') },
  { id: 'ar.abdurrahmaansudais', name: 'Abdur-Rahman As-Sudais', arabic: 'عبد الرحمن السديس', sources: [...islamic('ar.abdurrahmaansudais', [192, 128, 64]), ...everyayah('Abdurrahmaan_As-Sudais_192kbps', 'Abdurrahmaan_As-Sudais_64kbps')] },
  { id: 'ar.mahermuaiqly', name: 'Maher Al-Muaiqly', arabic: 'ماهر المعيقلي', sources: [...islamic('ar.mahermuaiqly'), ...everyayah('MaherAlMuaiqly128kbps', 'Maher_AlMuaiqly_64kbps')] },
  { id: 'ar.saoodshuraym', name: 'Saud Ash-Shuraim', arabic: 'سعود الشريم', sources: [...islamic('ar.saoodshuraym'), ...everyayah('Saood_ash-Shuraym_128kbps', 'Saood_ash-Shuraym_64kbps')] },
  { id: 'nasser-qatami', name: 'Nasser Al-Qatami', arabic: 'ناصر القطامي', sources: everyayah('Nasser_Alqatami_128kbps') },
  { id: 'ar.shaatree', name: 'Abu Bakr Ash-Shatri', arabic: 'أبو بكر الشاطري', sources: [...islamic('ar.shaatree'), ...everyayah('Abu_Bakr_Ash-Shaatree_128kbps', 'Abu_Bakr_Ash-Shaatree_64kbps')] },
  { id: 'ar.ahmedajamy', name: 'Ahmed Al-Ajmi', arabic: 'أحمد العجمي', sources: [...islamic('ar.ahmedajamy'), ...everyayah('Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', 'Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com')] },
  { id: 'ghamdi', name: 'Saad Al-Ghamdi', arabic: 'سعد الغامدي', sources: everyayah('Ghamadi_40kbps') },
  { id: 'ar.hanirifai', name: 'Hani Ar-Rifai', arabic: 'هاني الرفاعي', sources: [...islamic('ar.hanirifai', [192, 128, 64]), ...everyayah('Hani_Rifai_192kbps', 'Hani_Rifai_64kbps')] },
  { id: 'fares-abbad', name: 'Fares Abbad', arabic: 'فارس عباد', sources: everyayah('Fares_Abbad_64kbps') },
  { id: 'khalid-qahtani', name: 'Khalid Al-Qahtani', arabic: 'خالد القحطاني', sources: everyayah('Khaalid_Abdullaah_al-Qahtaanee_192kbps') },
  { id: 'ar.hudhaify', name: 'Ali Al-Hudhaify', arabic: 'علي الحذيفي', sources: [...islamic('ar.hudhaify'), ...everyayah('Hudhaify_128kbps', 'Hudhaify_64kbps')] },
  { id: 'ar.muhammadayyoub', name: 'Muhammad Ayyub', arabic: 'محمد أيوب', sources: [...islamic('ar.muhammadayyoub'), ...everyayah('Muhammad_Ayyoub_128kbps', 'Muhammad_Ayyoub_64kbps')] },
  { id: 'ar.muhammadjibreel', name: 'Muhammad Jibreel', arabic: 'محمد جبريل', sources: [...islamic('ar.muhammadjibreel'), ...everyayah('Muhammad_Jibreel_128kbps', 'Muhammad_Jibreel_64kbps')] },
  { id: 'ar.abdullahbasfar', name: 'Abdullah Basfar', arabic: 'عبد الله بصفر', sources: [...islamic('ar.abdullahbasfar', [192, 128, 64]), ...everyayah('Abdullah_Basfar_192kbps', 'Abdullah_Basfar_64kbps')] },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', arabic: 'محمود خليل الحصري', sources: [...islamic('ar.husary'), ...everyayah('Husary_128kbps', 'Husary_64kbps')], teacher: true },
  { id: 'ar.husarymujawwad', name: 'Al-Husary (Mujawwad)', arabic: 'الحصري – مجود', sources: [...islamic('ar.husarymujawwad'), ...everyayah('Husary_128kbps_Mujawwad', 'Husary_Mujawwad_64kbps')] },
  { id: 'ar.minshawi', name: 'Muhammad Siddiq Al-Minshawi', arabic: 'محمد صديق المنشاوي', sources: [...islamic('ar.minshawi'), ...everyayah('Minshawy_Murattal_128kbps')] },
  { id: 'ar.minshawimujawwad', name: 'Al-Minshawi (Mujawwad)', arabic: 'المنشاوي – مجود', sources: [...islamic('ar.minshawimujawwad', [64, 128]), ...everyayah('Minshawy_Mujawwad_192kbps', 'Minshawy_Mujawwad_64kbps')] },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit (Murattal)', arabic: 'عبد الباسط – مرتل', sources: [...islamic('ar.abdulbasitmurattal', [192, 128, 64]), ...everyayah('Abdul_Basit_Murattal_192kbps', 'Abdul_Basit_Murattal_64kbps')] },
  { id: 'abdulbasit-mujawwad', name: 'Abdul Basit (Mujawwad)', arabic: 'عبد الباسط – مجود', sources: everyayah('Abdul_Basit_Mujawwad_128kbps') },
  { id: 'tablawi', name: 'Mohammad At-Tablawi', arabic: 'محمد الطبلاوي', sources: everyayah('Mohammad_al_Tablaway_128kbps', 'Mohammad_al_Tablaway_64kbps') },
];

export const RECITER_BY_ID = Object.fromEntries(RECITERS.map((r) => [r.id, r]));

export function publicList() {
  return RECITERS.map(({ id, name, arabic, teacher }) => ({ id, name, arabic, teacher: !!teacher }));
}

export function sourceUrl(src, surah, ayah, global) {
  if (src.kind === 'islamic') return `${ISLAMIC}/${src.path}/${global}.mp3`;
  const pad = (n) => String(n).padStart(3, '0');
  return `${EVERYAYAH}/${src.path}/${pad(surah)}${pad(ayah)}.mp3`;
}

// Remembers which source answered for each reciter, so later ayahs go straight there.
const working = new Map();
export function orderedSources(id) {
  const r = RECITER_BY_ID[id];
  if (!r) return [];
  const w = working.get(id);
  return w == null ? r.sources : [r.sources[w], ...r.sources.filter((_, i) => i !== w)];
}
export function markWorking(id, src) {
  const i = RECITER_BY_ID[id]?.sources.indexOf(src);
  if (i >= 0) working.set(id, i);
}
