import { RecitationSession, STATUS } from './recitation/session.js';
import { SpeechTracker } from './recitation/speech.js';
import { QuranAsrTracker } from './recitation/quran-asr.js';
import { MaqamListener } from './maqam/live.js';
import { confidenceLabel } from './maqam/analyzer.js';
import { liveHtml, shortLabel, pitchX } from './maqam/ui.js';
import { tajweedAyah, RULES, LEGEND } from './tajweed.js';
import { recordSession, dueRanges, streak, surahProgress, emptyMemory } from './hifz.js';
import { PAGES, ayahsOnPage, pageOf, juzOf, hizbOf, juzFirstPage } from './mushaf-data.js';

// ---------------------------------------------------------------- helpers
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(`noor.${key}`); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`noor.${key}`, JSON.stringify(value)); } catch { /* storage unavailable */ }
  },
};

async function api(path) {
  const res = await fetch(path);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || `Request failed (${res.status})`), { status: res.status });
  return body;
}

function toast(message, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type ? `toast--${type}` : ''}`;
  el.textContent = message;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'error' ? 6000 : 3500);
}

const icons = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
};

// ---------------------------------------------------------------- state
const defaults = { translation: 'en', notesLang: 'mix', hintDelay: 4, fontSize: 34, theme: 'auto', transliteration: false, reciter: 'ar.alafasy', maqam: true, engine: 'auto', strictness: 'normal', tajweed: true, hifzHide: 'all', speed: 1, repeat: { each: 3, loops: 1, gap: 'echo' } };
// How close a recognised word must be to count as a near match (amber) rather
// than a mistake. The Quran model hears much more exactly, so it is judged
// more strictly.
const CLOSE = { browser: { gentle: 0.65, normal: 0.75, strict: 0.85 }, quran: { gentle: 0.8, normal: 0.88, strict: 0.95 } };
const reciterName = (id = state.settings.reciter) => state.reciters.find((r) => r.id === id)?.name || 'the reciter';
const state = {
  settings: { ...defaults, ...store.get('settings', {}) },
  surahs: [],
  surah: null,
  words: [],          // [{text, surah, ayah}] for the open surah
  ayahStart: [],      // ayahStart[ayah] = first word index
  wordEls: [],
  session: null,
  tracker: null,
  listening: false,
  lastSpeechAt: 0,
  stuckCount: 0,
  previewMarked: [],
  currentEl: null,
  ai: false,
  drawer: null,       // {surah, ayah, tab, lang}
  playing: null,      // {surah, ayah, continuous}: the ayah now playing
  player: null,       // the play list: {items, i, each, rep, loops, round, gap, repeat}
  page: null,         // open mushaf page, or null in the surah view
  reciters: [],
  maqam: { recite: null, audio: null, audioKey: null, solo: null, panel: null },
};
const surahCache = new Map();

function saveSettings() { store.set('settings', state.settings); applySettings(); }
function applySettings() {
  const root = document.documentElement;
  if (state.settings.theme === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', state.settings.theme);
  root.style.setProperty('--quran-size', `${state.settings.fontSize}px`);
}

// ---------------------------------------------------------------- sidebar
function renderSurahList(filter = '') {
  const q = filter.trim().toLowerCase();
  const items = state.surahs.filter((s) => !q
    || String(s.number) === q
    || s.transliteration.toLowerCase().replace(/[^a-z]/g, '').includes(q.replace(/[^a-z]/g, '') || '\u0000')
    || s.translation.toLowerCase().includes(q)
    || s.name.includes(filter.trim()));
  $('#surahList').innerHTML = items.map((s) => `
    <a class="surah-item ${state.surah?.number === s.number ? 'is-active' : ''}" href="#/surah/${s.number}" data-n="${s.number}">
      <span class="num-badge">${s.number}</span>
      <span class="meta"><b>${esc(s.transliteration)}</b><small>${esc(s.translation)} · ${s.verses} ayahs</small></span>
      <span class="ar">${esc(s.name)}</span>
    </a>`).join('') || '<div class="empty">No surah found</div>';
}

function closeSidebar() { $('#sidebar').classList.remove('is-open'); $('#scrim').classList.remove('is-open'); }

// ---------------------------------------------------------------- views
function renderHome() {
  stopRecitation(false);
  state.surah = null;
  state.page = null;
  state.words = []; state.wordEls = [];
  renderSurahList($('#search').value);
  const last = store.get('lastRead', null);
  const history = store.get('history', []);
  const picks = [1, 36, 67, 18, 55, 112].map((n) => state.surahs[n - 1]).filter(Boolean);
  const totalWords = history.reduce((a, h) => a + h.total, 0);
  const avg = history.length ? Math.round(history.reduce((a, h) => a + h.accuracy, 0) / history.length) : 0;

  $('#view').innerHTML = `
    <section class="welcome">
      <div class="kicker">As-salamu alaykum</div>
      <h1>Recite, and Noor will follow along</h1>
      <p>Pick a surah and press <b>Recite</b>. Every word you say lights up; a wrong or forgotten word is shown straight away, and if you get stuck the next word is gently revealed. Tap <b>Notes</b> on any ayah for colourful study notes from classical tafsir.</p>
      <div class="ar-verse">وَرَتِّلِ ٱلۡقُرۡءَانَ تَرۡتِيلًا<small>“And recite the Quran with measured recitation.” — Al-Muzzammil 73:4</small></div>
    </section>

    ${last ? `
      <h2 class="section-title">Continue</h2>
      <a class="card quick" href="#/surah/${last.surah}/${last.ayah}" style="max-width:340px">
        <span class="ar">${esc(state.surahs[last.surah - 1]?.name || '')}</span>
        <b>${esc(state.surahs[last.surah - 1]?.transliteration || '')}, ayah ${last.ayah}</b>
        <small>Pick up where you left off</small>
      </a>` : ''}

    <a class="card quick mushaf-cta" href="#/page/${store.get('lastPage', 1)}">
      <span class="ico">📖</span>
      <span><b>Read the mushaf</b><small>The 604-page Madani mushaf, page ${store.get('lastPage', 1)} · ${PAGES} pages</small></span>
    </a>

    <button class="anywhere-cta" data-anywhere>
      <span class="mic mic--small">${icons.mic}</span>
      <span><b>Recite anything</b><small>Start from any ayah – Noor finds where you are and follows along</small></span>
    </button>

    ${hifzPanelHtml()}

    <h2 class="section-title">Start with</h2>
    <div class="grid">
      ${picks.map((s) => `
        <a class="card quick" href="#/surah/${s.number}">
          <span class="ar">${esc(s.name)}</span>
          <b>${s.number}. ${esc(s.transliteration)}</b>
          <small>${esc(s.translation)} · ${s.verses} ayahs</small>
        </a>`).join('')}
    </div>

    <h2 class="section-title">What Noor does</h2>
    <div class="feature-row">
      <div class="card feature"><div class="ico">🎙️</div><h3>Follows your recitation</h3><p>Word-by-word tracking of what you recite, matched against the Uthmani mushaf text.</p></div>
      <div class="card feature"><div class="ico">🚩</div><h3>Catches mistakes</h3><p>Wrong words in red, skipped words outlined, and a review at the end so you can practise them again.</p></div>
      <div class="card feature"><div class="ico">💡</div><h3>Helps when you forget</h3><p>Pause for a few seconds and the next word appears. Hifz mode hides the text until you recite it.</p></div>
      <div class="card feature"><div class="ico">🗒️</div><h3>Colourful notes</h3><p>What the ayah says, key words, its lesson, and what Allah asks of us, grounded in Tafsir Ibn Kathir.</p></div>
      <button class="card feature feature--btn" data-mq-open="solo"><div class="ico">🎵</div><h3>Detects the maqam</h3><p>Hears which maqam you or the reciter are in: Bayati, Hijaz, Saba, Rast and more. Tap to try it.</p></button>
    </div>

    <h2 class="section-title">Your recitation ${history.length ? `· ${history.length} sessions · ${totalWords} words · ${avg}% average` : ''}</h2>
    <div class="card history">
      ${history.length ? history.slice(0, 8).map((h) => `
        <div class="history-row">
          <div><b>${esc(h.surahName)}</b> <small>· ayah ${h.fromAyah}${h.toAyah !== h.fromAyah ? `–${h.toAyah}` : ''}</small><br><small>${new Date(h.at).toLocaleString()}${h.maqam ? ` · 🎵 ${esc(h.maqam.name)}` : ''}</small></div>
          <small>${h.total} words${h.mistakes + h.skipped ? ` · ${h.mistakes + h.skipped} to review` : ''}</small>
          <span class="pill">${h.accuracy}%</span>
        </div>`).join('') : '<div class="empty">Your recitation sessions will appear here.</div>'}
    </div>`;
  $('#main').scrollTop = 0;
}

function hifzPanelHtml() {
  const mem = hifzMemory();
  if (!Object.keys(mem.ayahs).length) {
    return `
      <h2 class="section-title">Hifz</h2>
      <div class="card hifz-intro"><span class="ico">🧠</span><div><b>Test your memorisation</b>
        <p>Open any surah and press <b>Test my hifz</b>. The text is hidden and each word appears only when you recite it. Noor remembers every slip, marks your weak words, and tells you which ayahs to revise each day.</p></div></div>`;
  }
  const due = dueRanges(mem);
  const prog = surahProgress(mem);
  const mastered = Object.values(prog).reduce((a, p) => a + p.mastered, 0);
  const dueCount = due.reduce((a, r) => a + r.count, 0);
  const name = (s) => esc(state.surahs[s - 1]?.transliteration || `Surah ${s}`);
  return `
    <h2 class="section-title">Hifz revision</h2>
    <div class="hifz-stats">
      <div class="card stat"><b>🔥 ${streak(mem)}</b><small>day streak</small></div>
      <div class="card stat"><b>${mastered}</b><small>ayahs memorised</small></div>
      <div class="card stat"><b>${dueCount}</b><small>due for revision</small></div>
      <div class="card stat"><b>${Object.keys(mem.weak).length}</b><small>weak words</small></div>
    </div>
    <div class="card hifz-due">
      ${due.length ? due.slice(0, 8).map((r) => `
        <button class="due-row" data-revise="${r.surah}:${r.from}:${r.to}">
          <span><b>${name(r.surah)}</b> <small>ayah ${r.from}${r.to !== r.from ? `–${r.to}` : ''}</small></span>
          <small>${r.overdueDays >= 1 ? `${Math.floor(r.overdueDays)} day${r.overdueDays >= 2 ? 's' : ''} late` : 'due today'}</small>
          <span class="pill">${icons.mic} Revise</span>
        </button>`).join('') : '<div class="empty">Nothing due for revision. ما شاء الله, come back tomorrow.</div>'}
    </div>
    <div class="card mastery">
      ${Object.entries(prog).sort((a, b) => a[0] - b[0]).map(([s, p]) => {
        const total = state.surahs[s - 1]?.verses || 1;
        return `<a class="mastery-row" href="#/surah/${s}">
          <span>${name(Number(s))}</span>
          <span class="bar"><i class="learn" style="width:${Math.round(((p.mastered + p.learning) / total) * 100)}%"></i><i style="width:${Math.round((p.mastered / total) * 100)}%"></i></span>
          <small>${p.mastered}/${total} memorised</small></a>`;
      }).join('')}
    </div>`;
}

async function loadSurah(n) {
  if (!surahCache.has(n)) surahCache.set(n, api(`/api/surah/${n}`));
  try { return await surahCache.get(n); } catch (err) { surahCache.delete(n); throw err; }
}

async function renderSurah(n, ayah) {
  if (state.surah?.number !== n || state.page) {
    stopRecitation(false);
    state.page = null;
    $('#view').innerHTML = '<div class="skeleton" style="height:180px"></div><div class="skeleton"></div><div class="skeleton"></div>';
    let surah;
    try { surah = await loadSurah(n); } catch (err) { $('#view').innerHTML = `<div class="notice notice--error">${esc(err.message)}</div>`; return; }
    state.surah = surah;
    buildSurahDom(surah);
    renderSurahList($('#search').value);
    $(`.surah-item[data-n="${n}"]`)?.scrollIntoView({ block: 'nearest' });
    $('#main').scrollTop = 0;
  }
  if (ayah) {
    const el = $(`#a-${ayah}`);
    if (el) {
      // Re-centre once the Quran font has loaded, since it changes line heights.
      const go = () => el.scrollIntoView({ block: 'center', behavior: 'instant' });
      go();
      document.fonts?.ready.then(go);
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    }
  }
  store.set('lastRead', { surah: n, ayah: ayah || 1 });
  const pending = state.pendingStart;
  if (pending && pending.surah === n) {
    state.pendingStart = null;
    startRecitation(pending.ayah, pending.opts);
    if (pending.text && state.session) afterUpdate(state.session.commit(pending.text));
  }
}

function buildSurahDom(surah) {
  const words = [];
  const ayahStart = [];
  const { translation, transliteration } = state.settings;
  const verseHtml = surah.verses.map((v) => {
    ayahStart[v.number] = words.length;
    const spans = tajweedAyah(v.text).map((w, k) => {
      const i = words.push({ text: w.text, surah: surah.number, ayah: v.number }) - 1;
      return `<span class="w${k === 0 ? ' w--first' : ''}" data-i="${i}" data-wk="${surah.number}:${v.number}:${k}">${segHtml(w.segs)}</span>`;
    }).join(' ');
    return `
      <article class="ayah" id="a-${v.number}" data-ayah="${v.number}" data-s="${surah.number}" data-key="${surah.number}:${v.number}" data-first="${ayahStart[v.number]}">
        <div class="ayah-top">
          <span class="ayah-ref">${surah.number}:${v.number}</span>
          <div class="ayah-actions">
            <button class="act" data-act="play" title="Listen">${icons.play}<span>Listen</span></button>
            <button class="act" data-act="recite" title="Recite from this ayah">${icons.mic}<span>Recite</span></button>
            <button class="act act--notes" data-act="notes" title="Study notes">${icons.notes}<span>Notes</span></button>
            <button class="act" data-act="copy" title="Copy">${icons.copy}</button>
          </div>
        </div>
        <p class="arabic" lang="ar">${spans} <span class="ayah-end">﴿${toArabicDigits(v.number)}﴾</span></p>
        ${transliteration ? `<p class="translit">${esc(v.transliteration)}</p>` : ''}
        ${translation === 'en' || translation === 'both' ? `<p class="tr tr-en">${esc(v.en)}</p>` : ''}
        ${translation === 'ur' || translation === 'both' ? `<p class="tr tr-ur" lang="ur">${esc(v.ur)}</p>` : ''}
      </article>`;
  }).join('');

  const showBismillah = surah.number !== 1 && surah.number !== 9;
  const tajweedOn = state.settings.tajweed !== false;
  $('#view').innerHTML = `
    <section class="surah-hero">
      <div class="ar-name">${esc(surah.name)}</div>
      <h1>${surah.number}. ${esc(surah.transliteration)}</h1>
      <div class="sub">${esc(surah.translation)} · ${surah.type === 'meccan' ? 'Makki' : 'Madani'} · ${surah.verses.length} ayahs</div>
      <div class="hero-actions">
        <button class="btn btn--primary" data-hero="recite">${icons.mic} Recite from the start</button>
        <button class="btn" data-hero="hifz">🧠 Test my hifz</button>
        <button class="btn" data-hero="play">${icons.play} Listen to surah</button>
        <label class="reciter-pick" title="Reciter">🎙
          <select id="heroReciter" aria-label="Reciter">${state.reciters.map((r) => `<option value="${r.id}" ${r.id === state.settings.reciter ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
        </label>
      </div>
      <div class="hero-tools">
        <button class="tool-toggle ${tajweedOn ? 'is-on' : ''}" data-tajweed-toggle aria-pressed="${tajweedOn}">🎨 Tajweed colours</button>
        <a class="tool-toggle" href="#/page/${pageOf(surah.number, 1)}">📖 Mushaf page</a>
        <button class="tool-toggle" data-repeat-open>🔁 Listen &amp; repeat</button>
        <button class="tool-toggle" data-weak-toggle hidden title="Words you often get wrong">⚠ Weak spots <b></b></button>
      </div>
      <div class="tj-legend" ${tajweedOn ? '' : 'hidden'}>
        ${LEGEND.map((k) => `<button class="tj-chip" data-tj-focus="${k}" title="${esc(RULES[k].how)}"><i class="tj-dot tj-dot--${k}"></i>${esc(RULES[k].name)}<small>${esc(RULES[k].counts)}</small></button>`).join('')}
        <span class="tj-hint">Tap a coloured letter to see how to read it</span>
      </div>
    </section>
    ${showBismillah ? `<div class="bismillah ${tajweedOn ? 'tajweed' : ''}" lang="ar">${tajweedAyah(BISMILLAH).map((w) => segHtml(w.segs)).join(' ')}</div>` : ''}
    <div id="ayahs" class="${tajweedOn ? 'tajweed' : ''}">${verseHtml}</div>`;

  state.words = words;
  state.ayahStart = ayahStart;
  state.wordEls = $$('.w', $('#view'));
  applyWeak();
}

const BISMILLAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
const segHtml = (segs) => segs.map((x) => (x.rule ? `<span class="tj tj--${x.rule}" data-tj="${x.rule}">${esc(x.text)}</span>` : esc(x.text))).join('');

const hifzMemory = () => ({ ...emptyMemory(), ...store.get('hifzMem', {}) });
const surahMeta = (n) => state.surahs[n - 1] || { number: n, transliteration: `Surah ${n}`, name: '', verses: 0 };
const ayahEl = (s, a) => $(`#ayahs .ayah[data-key="${s}:${a}"]`);
const firstWordOf = (s, a) => Number(ayahEl(s, a)?.dataset.first ?? -1);

// Mark the words this reciter keeps getting wrong.
function applyWeak() {
  if (!state.wordEls.length) return;
  const weak = new Set(Object.keys(hifzMemory().weak));
  let n = 0;
  for (const el of state.wordEls) { const on = weak.has(el.dataset.wk); el.classList.toggle('w--weak', on); n += on; }
  const btn = $('[data-weak-toggle]');
  if (btn) { btn.hidden = !n; $('b', btn).textContent = n; }
}

function setTajweed(on) {
  state.settings.tajweed = on;
  saveSettings();
  $('#ayahs')?.classList.toggle('tajweed', on);
  $('.bismillah')?.classList.toggle('tajweed', on);
  const t = $('[data-tajweed-toggle]');
  if (t) { t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on); }
  const legend = $('.tj-legend');
  if (legend) legend.hidden = !on;
  focusRule(null);
  hideTajweedTip();
}

// Show only one rule's colour, to practise it across the page.
function focusRule(rule) {
  const box = $('#ayahs');
  if (!box) return;
  const next = rule && box.dataset.tjFocus !== rule ? rule : '';
  if (next) box.dataset.tjFocus = next; else delete box.dataset.tjFocus;
  $$('.tj-chip').forEach((c) => c.classList.toggle('is-active', c.dataset.tjFocus === next));
  if (next) toast(`Showing only ${RULES[next].name} – ${$$(`#ayahs .tj[data-tj="${next}"], #ayahs .tj[data-tj^="${next}-"]`).length} in this surah`);
}

function showTajweedTip(el) {
  hideTajweedTip();
  const rule = RULES[el.dataset.tj];
  if (!rule) return;
  const ayah = Number(el.closest('.ayah')?.dataset.ayah) || 0;
  const tip = document.createElement('div');
  tip.className = 'tj-tip';
  tip.id = 'tjTip';
  tip.innerHTML = `
    <div class="tj-tip-head"><i class="tj-dot tj-dot--${el.dataset.tj}"></i><b>${esc(rule.name)}</b><span lang="ar">${esc(rule.arabic)}</span></div>
    <div class="tj-tip-letters" lang="ar">${esc(el.textContent)}</div>
    ${rule.counts !== '–' ? `<div class="tj-tip-counts">Hold for <b>${esc(rule.counts)}</b> counts</div>` : ''}
    <p>${esc(rule.how)}</p>
    ${ayah ? `<button class="btn btn--small" data-tip-play="${ayah}">${icons.play} Hear ${esc(reciterName())} read it</button>` : ''}`;
  document.body.append(tip);
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const left = Math.max(10, Math.min(window.innerWidth - w - 10, r.left + r.width / 2 - w / 2));
  const top = r.top - h - 10 > 10 ? r.top - h - 10 : r.bottom + 10;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}
function hideTajweedTip() { $('#tjTip')?.remove(); }

function applyHifzView() {
  const on = $('#hifzToggle').checked;
  const v = $('#view');
  v.classList.toggle('hifz', on);
  v.classList.toggle('hifz-first', on && state.settings.hifzHide === 'first');
  v.classList.toggle('hifz-meaning', on && state.settings.hifzHide === 'meaning');
}

function showHifzTest() {
  const n = state.surah.verses.length;
  const opt = (v, label) => `<option value="${v}" ${state.settings.hifzHide === v ? 'selected' : ''}>${label}</option>`;
  showModal(`
    <div class="drawer-kicker">Hifz test · ${esc(state.surah.transliteration)}</div>
    <h2>Test your memorisation</h2>
    <p class="sub">The text is hidden. Each word appears only when you recite it. If you pause, the next word is shown as a hint, and counted. Every slip is remembered, so Noor can tell you what to revise and when.</p>
    <div class="hz-modes">
      <label class="hz-mode"><input type="radio" name="hzMode" value="range" checked><span><b>Recite a passage</b><small>From memory, from one ayah to another</small></span></label>
      <label class="hz-mode"><input type="radio" name="hzMode" value="next"><span><b>What comes next?</b><small>Noor shows a random ayah and you continue from memory</small></span></label>
    </div>
    <div class="hz-range">
      <label>From ayah <input type="number" id="hzFrom" min="1" max="${n}" value="1"></label>
      <label>to <input type="number" id="hzTo" min="1" max="${n}" value="${Math.min(n, 10)}"></label>
      <button class="link" data-hz-all="${n}">whole surah</button>
    </div>
    <div class="field"><label for="hzHide">While you recite, show<small>A small cue makes it easier</small></label>
      <select id="hzHide">${opt('all', 'Nothing (hardest)')}${opt('first', 'The first word of each ayah')}${opt('meaning', 'The meaning (translation)')}</select></div>
    <div class="modal-actions"><button class="btn" data-close>Cancel</button><button class="btn btn--primary" data-hz-start>${icons.mic} Start the test</button></div>`);
}

function startHifzTest() {
  const n = state.surah.verses.length;
  const clamp = (x) => Math.max(1, Math.min(n, Math.round(Number(x)) || 1));
  let from = clamp($('#hzFrom').value);
  let to = clamp($('#hzTo').value);
  if (to < from) [from, to] = [to, from];
  const mode = $('input[name="hzMode"]:checked')?.value || 'range';
  state.settings.hifzHide = $('#hzHide').value;
  saveSettings();
  closeModal();
  if (mode === 'next') {
    // Show ayah `cue`, then the reciter continues with the one after it.
    const hi = Math.max(Math.min(to, n) - 1, 1);
    const lo = Math.min(from, hi);
    const cue = lo + Math.floor(Math.random() * (hi - lo + 1));
    const start = cue + 1;
    $$('.ayah.hz-cue').forEach((a) => a.classList.remove('hz-cue'));
    $(`#a-${cue}`)?.classList.add('hz-cue');
    $(`#a-${cue}`)?.scrollIntoView({ block: 'center' });
    startRecitation(start, { mode: 'hifz', to: start, status: `Ayah ${cue} is shown – recite the ayah that comes after it` });
  } else {
    $(`#a-${from}`)?.scrollIntoView({ block: 'center' });
    startRecitation(from, { mode: 'hifz', to, status: `Hifz test · recite ayah ${from}${to > from ? `–${to}` : ''} from memory` });
  }
}

// ---------------------------------------------------------------- recitation
const STATUS_CLASS = {
  [STATUS.CORRECT]: 'w--correct', [STATUS.CLOSE]: 'w--close', [STATUS.MISTAKE]: 'w--mistake',
  [STATUS.SKIPPED]: 'w--skipped', [STATUS.HINTED]: 'w--hinted',
};
const ALL_STATUS_CLASSES = [...Object.values(STATUS_CLASS), 'w--preview', 'w--current', 'peek'];

// Which recogniser to use: the Quran model when it is installed (or chosen),
// otherwise the browser's speech recognition.
function pickEngine() {
  const st = state.asr || {};
  const quranReady = st.installed && st.runtime && QuranAsrTracker.supported;
  if (state.settings.engine === 'browser') return SpeechTracker.supported ? 'browser' : quranReady ? 'quran' : null;
  if (state.settings.engine === 'quran') return quranReady ? 'quran' : null;
  return quranReady ? 'quran' : SpeechTracker.supported ? 'browser' : null;
}

function startRecitation(fromAyah = 1, opts = {}) {
  if (!state.words.length) return;
  const startIndex = opts.startIndex ?? state.ayahStart[fromAyah] ?? 0;
  const engine = pickEngine();
  if (!engine) return showAsrSetup(true);
  stopRecitation(false);
  stopAudio();
  for (const el of state.wordEls) el.classList.remove(...ALL_STATUS_CLASSES), el.removeAttribute('data-heard');

  const close = CLOSE[engine][state.settings.strictness] ?? CLOSE[engine].normal;
  const session = new RecitationSession(state.words, startIndex, { closeThreshold: close });
  session.engine = engine;
  session.mode = opts.mode || 'recite';
  session.stopAt = opts.stopIndex ?? (opts.to ? (state.ayahStart[opts.to + 1] ?? state.words.length) : null);
  session.hifzBefore = $('#hifzToggle').checked;
  if (session.mode === 'hifz') $('#hifzToggle').checked = true;
  hideTajweedTip();
  state.session = session;
  state.stuckCount = 0;
  state.lastSpeechAt = Date.now();
  state.previewMarked = [];

  const tracker = engine === 'quran' ? new QuranAsrTracker() : new SpeechTracker({ lang: 'ar-SA' });
  state.tracker = tracker;
  tracker.addEventListener('level', (e) => $('#reciteBar').style.setProperty('--lvl', e.detail.toFixed(2)));
  tracker.addEventListener('final', (e) => {
    state.lastSpeechAt = Date.now();
    $('#heard').textContent = e.detail;
    const ops = session.commit(e.detail);
    afterUpdate(ops);
  });
  tracker.addEventListener('interim', (e) => {
    if (e.detail) { state.lastSpeechAt = Date.now(); $('#heard').textContent = e.detail; }
    session.preview(e.detail);
    afterUpdate([]);
  });
  tracker.addEventListener('state', (e) => {
    state.listening = e.detail === 'listening';
    $('#reciteBar').classList.toggle('is-idle', !state.listening);
    if (e.detail === 'stopped' && state.session === session) finishRecitation(session.showSummary ?? true);
  });
  tracker.addEventListener('error', (e) => {
    if (e.detail.code === 'model-missing') { finishRecitation(false); return showAsrSetup(true); }
    toast(e.detail.message, 'error');
    if (!tracker.active && state.session === session) finishRecitation();
  });

  $('#reciteBar').hidden = false;
  $('#reciteBar').classList.add('is-idle');
  $('#reciteStatus').textContent = opts.status || `Listening… recite from ayah ${state.words[startIndex].ayah}`;
  $('#engineBadge').textContent = engine === 'quran' ? 'Quran model' : 'Browser';
  $('#engineBadge').className = `engine-badge engine-badge--${engine}`;
  $('#heard').textContent = '';
  applyHifzView();
  markAhead();
  updateStats();
  setCurrent(session.pos);
  tracker.start();
  session.startedAt = Date.now();
  for (const id of ['#stCorrect', '#stMistake', '#stSkip', '#stHint']) { $(id).textContent = '0'; $(id).dataset.v = '0'; }
  tickTimer();
  state.stuckTimer = setInterval(() => { tickTimer(); checkStuck(); }, 400);
  startMaqamRecite();
}

function afterUpdate(ops) {
  const s = state.session;
  if (!s) return;
  for (const op of ops) if (op.e != null) paintWord(op.e);
  for (const i of state.previewMarked) state.wordEls[i]?.classList.remove('w--preview');
  state.previewMarked = [];
  for (let i = s.pos; i < s.previewPos; i++) { state.wordEls[i]?.classList.add('w--preview'); state.previewMarked.push(i); }
  const newMistake = ops.find((o) => o.type === 'sub' && o.e != null);
  if (newMistake) state.wordEls[newMistake.e]?.classList.add('pop');
  if (ops.some((o) => o.e != null)) state.stuckCount = 0;
  setCurrent(s.previewPos);
  markAhead();
  updateStats();
  if (s.stopAt != null && s.pos >= s.stopAt && !s.finished && !s.stopping) {
    s.stopping = true;
    $('#reciteStatus').textContent = 'Done. ما شاء الله';
    setTimeout(() => state.session === s && stopRecitation(true), 900);
  }
  if (s.finished) {
    $('#reciteStatus').textContent = `${state.page ? 'Page' : 'Surah'} complete. ما شاء الله`;
    setTimeout(() => state.session === s && stopRecitation(true), 1200);
  }
}

function paintWord(i, session = state.session) {
  const el = state.wordEls[i];
  if (!el || !session) return;
  const st = session.status[i];
  el.classList.remove(...Object.values(STATUS_CLASS), 'w--preview', 'peek');
  if (STATUS_CLASS[st]) el.classList.add(STATUS_CLASS[st]);
  const heard = session.heardFor[i];
  if ((st === STATUS.MISTAKE || st === STATUS.CLOSE) && heard) el.dataset.heard = heard;
  else el.removeAttribute('data-heard');
}

function setCurrent(i) {
  state.currentEl?.classList.remove('w--current');
  const el = state.wordEls[i];
  state.currentEl = el || null;
  if (!el) return;
  el.classList.add('w--current');
  const w = state.words[i];
  const key = `${w.surah}:${w.ayah}`;
  $$('.ayah.is-reciting').forEach((a) => a.dataset.key !== key && a.classList.remove('is-reciting'));
  ayahEl(w.surah, w.ayah)?.classList.add('is-reciting');
  const r = el.getBoundingClientRect();
  const bar = $('#reciteBar').getBoundingClientRect();
  if (r.top < 90 || r.bottom > bar.top - 30) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const sm = surahMeta(w.surah);
  $('#reciteStatus').textContent = `${sm.transliteration} · Ayah ${w.ayah}${state.page ? ` · Page ${state.page}` : ` of ${sm.verses}`}`;
}

// In hifz mode, ayahs after the current one stay hidden.
function markAhead() {
  const s = state.session;
  if (!s) return;
  const w = state.words[Math.min(s.previewPos, state.words.length - 1)];
  const cur = w ? firstWordOf(w.surah, w.ayah) : 0;
  $$('#ayahs .ayah').forEach((a) => a.classList.toggle('is-ahead', Number(a.dataset.first) > cur));
}

function setStat(sel, v) {
  const el = $(sel);
  if (el.dataset.v === String(v)) return;
  const grew = Number(v) > Number(el.dataset.v || 0);
  el.textContent = v;
  el.dataset.v = v;
  if (grew) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

function tickTimer() {
  const s = state.session;
  if (!s) return;
  const t = Math.floor((Date.now() - s.startedAt) / 1000);
  $('#rbTimer').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

function updateStats() {
  const sum = state.session.summary();
  const s = state.session;
  setStat('#stCorrect', sum.correct + sum.close);
  setStat('#stMistake', sum.mistakes);
  setStat('#stSkip', sum.skipped);
  setStat('#stHint', s.hinted.size);
  $('#stAcc').textContent = sum.total ? `${sum.accuracy}%` : '–';
  const ring = $('#accRing');
  ring.style.setProperty('--acc', sum.total ? sum.accuracy : 0);
  ring.style.setProperty('--acc-c', sum.accuracy >= 90 ? 'var(--ok)' : sum.accuracy >= 70 ? 'var(--close)' : 'var(--bad)');
  const end = s.stopAt ?? state.words.length;
  $('#reciteBar').style.setProperty('--prog', Math.min(1, Math.max(0, (s.pos - s.startIndex) / Math.max(1, end - s.startIndex))));
}

// The reciter has paused: reveal the next word, then a little more.
function checkStuck() {
  const s = state.session;
  if (!s || !state.listening || s.finished) return;
  const now = Date.now();
  const quietFor = (now - state.lastSpeechAt) / 1000;
  if (s.idleSeconds(now) < state.settings.hintDelay || quietFor < 1.5) return;
  const i = s.hint(now);
  state.stuckCount++;
  const el = state.wordEls[i];
  el?.classList.add('peek', 'pop');
  setTimeout(() => el?.classList.remove('pop'), 700);
  if (state.stuckCount >= 2) {
    for (let k = i + 1; k < i + 4 && k < state.words.length; k++) {
      const e2 = state.wordEls[k];
      if (e2) { e2.classList.add('peek'); setTimeout(() => s.status[k] === STATUS.PENDING && e2.classList.remove('peek'), 3500); }
    }
  }
  const bubble = $('#hintBubble');
  $('#hintWord').textContent = state.stuckCount >= 2
    ? state.words.slice(i, i + 3).map((w) => w.text).join(' ')
    : state.words[i].text;
  bubble.hidden = false;
  clearTimeout(state.hintHide);
  state.hintHide = setTimeout(() => { bubble.hidden = true; }, 3500);
  updateStats();
}

function stopRecitation(showSummary = true) {
  if (!state.session) return;
  const t = state.tracker;
  if (t instanceof QuranAsrTracker && t.active) {
    // Let the last phrase be recognised first; 'stopped' then finishes the session.
    state.session.showSummary = showSummary;
    $('#reciteStatus').textContent = 'Finishing… checking your last words';
    t.stop();
    return;
  }
  t?.stop();
  finishRecitation(showSummary);
}

function finishRecitation(showSummary = true) {
  const s = state.session;
  if (!s) return;
  state.session = null;
  state.tracker?.stop();
  state.tracker = null;
  state.listening = false;
  clearInterval(state.stuckTimer);
  $('#hintBubble').hidden = true;
  $('#reciteBar').hidden = true;
  $('#view').classList.remove('hifz', 'hifz-first', 'hifz-meaning');
  if (s.mode === 'hifz') $('#hifzToggle').checked = s.hifzBefore;
  state.currentEl?.classList.remove('w--current');
  for (const i of state.previewMarked) state.wordEls[i]?.classList.remove('w--preview');
  $$('.ayah.is-reciting, .ayah.is-ahead').forEach((a) => a.classList.remove('is-reciting', 'is-ahead'));
  $$('.w.peek').forEach((w) => w.classList.remove('peek'));
  s.flush();
  for (let i = s.startIndex; i < s.pos; i++) paintWord(i, s);
  const sum = s.summary();
  sum.maqam = stopMaqamRecite();
  if (!sum.total) return;
  const w0 = s.words[s.startIndex];
  const w1 = s.words[Math.max(s.pos - 1, s.startIndex)];
  const fromAyah = w0.ayah;
  const toAyah = w1.ayah;
  const name0 = surahMeta(w0.surah).transliteration;
  sum.title = (state.page ? `Page ${state.page} · ` : '') + (w0.surah === w1.surah
    ? `${name0} · ayah ${fromAyah}${toAyah !== fromAyah ? `–${toAyah}` : ''}`
    : `${name0} ${w0.surah}:${fromAyah} – ${surahMeta(w1.surah).transliteration} ${w1.surah}:${toAyah}`);
  const history = store.get('history', []);
  history.unshift({ at: Date.now(), surah: w0.surah, surahName: name0, fromAyah, toAyah, ...pick(sum, 'total', 'correct', 'mistakes', 'skipped', 'hinted', 'accuracy', 'maqam') });
  store.set('history', history.slice(0, 100));
  // Spaced revision and weak words.
  const now = Date.now();
  const to = s.stopAt != null ? Math.min(s.pos, s.stopAt) : s.pos;
  const mem = recordSession(hifzMemory(), { words: s.words, status: s.status, from: s.startIndex, to, now, mode: s.mode });
  store.set('hifzMem', mem);
  applyWeak();
  const graded = Object.entries(mem.ayahs).filter(([, v]) => v.last === now);
  if (graded.length) {
    const nextDue = Math.min(...graded.map(([, v]) => v.due));
    sum.revision = { days: Math.max(1, Math.round((nextDue - now) / 86400000)), streak: streak(mem, now), ayahs: graded.length, hifz: s.mode === 'hifz' };
  }
  if (showSummary) showSummaryModal(sum, fromAyah, toAyah);
  setTimeout(() => $$('.ayah.hz-cue').forEach((a) => a.classList.remove('hz-cue')), 300);
}

const pick = (o, ...keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

function showSummaryModal(sum, fromAyah, toAyah) {
  const mood = sum.accuracy >= 95 ? 'Excellent, ما شاء الله!' : sum.accuracy >= 80 ? 'Very good, keep going!' : 'Good effort, practise the marked words.';
  const LABEL = { mistake: 'Wrong word', skipped: 'Skipped', hinted: 'Needed hint', close: 'Check' };
  showModal(`
    <h2>${mood}</h2>
    <p class="sub">${esc(sum.title)}</p>
    ${sum.revision ? `<p class="revise-note">🔁 ${sum.revision.ayahs} ayah${sum.revision.ayahs > 1 ? 's' : ''} added to your revision · next review in <b>${sum.revision.days} day${sum.revision.days > 1 ? 's' : ''}</b>${sum.revision.streak > 1 ? ` · 🔥 ${sum.revision.streak}-day streak` : ''}</p>` : ''}
    <div class="score">
      <div class="ring" style="--p:${sum.accuracy}"><span>${sum.accuracy}%</span></div>
      <div class="score-stats">
        <div><b style="color:var(--ok)">${sum.correct}</b>correct</div>
        <div><b style="color:var(--bad)">${sum.mistakes}</b>wrong</div>
        <div><b style="color:var(--skip)">${sum.skipped}</b>skipped</div>
        <div><b style="color:var(--hint)">${sum.hinted}</b>with hint</div>
        ${sum.close ? `<div><b style="color:var(--close)">${sum.close}</b>to check</div>` : ''}
      </div>
    </div>
    ${sum.maqam ? `
      <button class="maqam-summary" data-mq-open="last">
        <span>🎵</span><span>You recited in <b>maqam ${esc(sum.maqam.name)}</b> <span lang="ar">(${esc(sum.maqam.arabic)})</span> on ${esc(sum.maqam.tonicName)}<small>${esc(sum.maqam.confidence)} · tap for details</small></span>
      </button>` : ''}
    ${sum.issues.length ? `
      <h3 style="margin:0 0 4px;font-size:15px">Words to review</h3>
      <div class="issue-list">
        ${sum.issues.slice(0, 40).map((it) => `
          <button class="issue" data-goto="${it.index}">
            <span class="lbl lbl--${it.status}">${LABEL[it.status]}</span>
            <span><small>Ayah ${it.surah}:${it.ayah}${it.heard ? ` · you said <span lang="ar" style="font-family:var(--arabic);font-size:17px">${esc(it.heard)}</span>` : ''}</small></span>
            <span class="ar" lang="ar">${esc(it.word)}</span>
          </button>`).join('')}
      </div>` : '<p>Every word was recited correctly.</p>'}
    <div class="modal-actions">
      ${sum.issues.length ? `<button class="btn" data-again="${Math.max(0, firstWordOf(sum.issues[0].surah, sum.issues[0].ayah))}">${icons.mic} Practise from ayah ${sum.issues[0].ayah}</button>` : ''}
      ${state.page && state.page < PAGES ? `<a class="btn" href="#/page/${state.page + 1}" data-close>Next page →</a>` : ''}
      <button class="btn btn--primary" data-close>Done</button>
    </div>`);
}

// ---------------------------------------------------------------- audio
const audio = () => $('#audio');
function audioUrl(surah, ayah) {
  // Served through our own server so the maqam detector may analyse it.
  return `/api/audio/${state.settings.reciter}/${surah}/${ayah}.mp3`;
}
// Plays one ayah, or the rest of the surah from it. Tapping the playing ayah stops it.
function playAyah(ayah, continuous = false, surahNo = state.surah?.number) {
  const n = surahMeta(surahNo).verses;
  if (!surahNo || ayah < 1 || ayah > n) return stopAudio();
  const p = state.playing;
  if (p && p.surah === surahNo && p.ayah === ayah && !audio().paused && !state.player?.repeat) { stopAudio(); return; }
  const items = [];
  for (let a = ayah; a <= (continuous ? n : ayah); a++) items.push({ surah: surahNo, ayah: a });
  playList(items);
}

// A play list, optionally repeating each ayah and the whole list.
// gap: 'none' | 'short' (1.5 s) | 'echo' (a pause as long as the ayah, to repeat it).
function playList(items, opts = {}) {
  if (!items.length) return;
  stopAudio();
  state.player = {
    items, i: 0, rep: 1, round: 1,
    each: opts.each || 1, loops: opts.loops ?? 1, gap: opts.gap || 'none', repeat: !!opts.repeat,
  };
  playCurrent();
}

function playCurrent() {
  const p = state.player;
  if (!p) return;
  const it = p.items[p.i];
  const a = audio();
  clearTimeout(state.gapTimer);
  p.waiting = false;
  $$('.ayah.is-playing').forEach((el) => el.classList.remove('is-playing'));
  state.playing = { surah: it.surah, ayah: it.ayah, continuous: p.items.length > 1 };
  a.src = audioUrl(it.surah, it.ayah);
  a.playbackRate = state.settings.speed || 1;
  startMaqamAudio();
  a.play().catch(() => toast('Could not play audio. Check your internet connection.', 'error'));
  const el = ayahEl(it.surah, it.ayah);
  if (el) {
    el.classList.add('is-playing');
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight - 120) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  syncPlayButtons();
  renderPlayerBar();
}

function nextStep(p) {
  if (p.rep < p.each) return { ...p, rep: p.rep + 1 };
  if (p.i + 1 < p.items.length) return { ...p, i: p.i + 1, rep: 1 };
  if (p.loops === 0 || p.round < p.loops) return { ...p, i: 0, rep: 1, round: p.round + 1 };
  return null;
}

function advance() {
  const p = state.player;
  if (!p) return;
  const next = nextStep(p);
  if (!next) { stopAudio(); if (p.repeat) toast('Repetition complete. بارك الله فيك'); return; }
  Object.assign(p, next);
  playCurrent();
}

function onAudioEnded() {
  const p = state.player;
  if (!p) return;
  if (!nextStep(p)) return advance();
  const dur = audio().duration || 0;
  const wait = p.gap === 'echo' ? (dur / (state.settings.speed || 1)) * 1000 + 700 : p.gap === 'short' ? 1500 : 0;
  if (!wait) return advance();
  p.waiting = true;
  renderPlayerBar();
  state.gapTimer = setTimeout(advance, wait);
}

function stopAudio() {
  const a = audio();
  a.pause();
  clearTimeout(state.gapTimer);
  state.player = null;
  state.playing = null;
  stopMaqamAudio();
  $$('.ayah.is-playing').forEach((el) => el.classList.remove('is-playing'));
  syncPlayButtons();
  renderPlayerBar();
}

function playerAction(act) {
  const p = state.player;
  const a = audio();
  if (!p) return;
  if (act === 'toggle') {
    if (p.waiting) { clearTimeout(state.gapTimer); p.waiting = false; p.held = true; }
    else if (p.held) { p.held = false; advance(); return; }
    else if (a.paused) a.play().catch(() => {});
    else a.pause();
  } else if (act === 'next' || act === 'prev') {
    p.i = Math.max(0, Math.min(p.items.length - 1, p.i + (act === 'next' ? 1 : -1)));
    p.rep = 1; p.held = false;
    playCurrent();
    return;
  } else if (act === 'speed') {
    const speeds = [0.75, 1, 1.25, 1.5];
    state.settings.speed = speeds[(speeds.indexOf(state.settings.speed || 1) + 1) % speeds.length];
    saveSettings();
    a.playbackRate = state.settings.speed;
  } else if (act === 'repeat') {
    return showRepeat();
  } else if (act === 'stop') {
    return stopAudio();
  }
  renderPlayerBar();
}

function renderPlayerBar() {
  const bar = $('#playerBar');
  const p = state.player;
  const show = !!p && !state.session;
  bar.hidden = !show;
  document.body.classList.toggle('has-player', show);
  if (!show) return;
  const it = p.items[p.i];
  const sm = surahMeta(it.surah);
  const a = audio();
  $('#pbTitle').textContent = `${sm.transliteration} · ${it.surah}:${it.ayah}`;
  const bits = [reciterName()];
  if (p.items.length > 1) bits.push(`ayah ${p.i + 1} of ${p.items.length}`);
  if (p.each > 1) bits.push(`repeat ${p.rep} of ${p.each}`);
  if (p.loops !== 1) bits.push(`round ${p.round}${p.loops ? ` of ${p.loops}` : ''}`);
  $('#pbSub').textContent = bits.join(' · ');
  const turn = p.waiting && p.gap === 'echo';
  $('#pbTurn').hidden = !turn;
  bar.classList.toggle('is-turn', turn);
  const playing = !a.paused && !p.waiting && !p.held;
  $('[data-pb="toggle"]').innerHTML = playing || p.waiting ? icons.pause : icons.play;
  $('[data-pb="speed"]').textContent = `${state.settings.speed || 1}×`;
  $('#pbProgress').style.setProperty('--prog', (p.i + (p.rep - 1) / p.each + 1 / p.each) / p.items.length);
}

function syncPlayButtons() {
  const key = state.playing ? `${state.playing.surah}:${state.playing.ayah}` : '';
  $$('[data-act="play"]').forEach((b) => {
    const on = b.closest('.ayah').dataset.key === key;
    b.innerHTML = `${on ? icons.pause : icons.play}<span>${on ? 'Pause' : 'Listen'}</span>`;
  });
}

// The ayahs the repeat dialog offers: the open page, or the open surah.
function repeatCandidates() {
  if (state.page) return ayahsOnPage(state.page);
  if (!state.surah) return [];
  return state.surah.verses.map((v) => ({ surah: state.surah.number, ayah: v.number }));
}

function showRepeat(from, to) {
  const list = repeatCandidates();
  if (!list.length) return;
  const r = state.settings.repeat || {};
  const cur = state.playing ? list.findIndex((x) => x.surah === state.playing.surah && x.ayah === state.playing.ayah) : -1;
  let fi = from ? list.findIndex((x) => x.surah === from.surah && x.ayah === from.ayah) : cur >= 0 ? cur : 0;
  if (fi < 0) fi = 0;
  let ti = to ? list.findIndex((x) => x.surah === to.surah && x.ayah === to.ayah) : state.page ? list.length - 1 : Math.min(list.length - 1, fi + 4);
  if (ti < fi) ti = fi;
  const opts = (sel) => list.map((x, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(surahMeta(x.surah).transliteration)} ${x.surah}:${x.ayah}</option>`).join('');
  const choose = (name, values, cur) => `<select id="${name}">${values.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  showModal(`
    <div class="drawer-kicker">Listen &amp; repeat · ${esc(reciterName())}</div>
    <h2>Memorise by listening</h2>
    <p class="sub">Listen to the sheikh and repeat after him. With <b>“Pause for me”</b> Noor waits as long as the ayah lasted, so you can recite it back before it plays again.</p>
    <div class="rp-grid">
      <label>From<select id="rpFrom">${opts(fi)}</select></label>
      <label>To<select id="rpTo">${opts(ti)}</select></label>
      <label>Repeat each ayah${choose('rpEach', [1, 2, 3, 5, 7, 10, 20, 40].map((n) => [n, n === 1 ? 'Once' : `${n} times`]), r.each ?? 3)}</label>
      <label>Then repeat it all${choose('rpLoops', [[1, 'No'], [2, '2 times'], [3, '3 times'], [5, '5 times'], [10, '10 times'], [0, 'Until I stop']], r.loops ?? 1)}</label>
      <label>Between repeats${choose('rpGap', [['echo', 'Pause for me to repeat'], ['short', 'Short pause'], ['none', 'No pause']], r.gap || 'echo')}</label>
      <label>Speed${choose('rpSpeed', [0.75, 1, 1.25, 1.5].map((x) => [x, x === 1 ? 'Normal' : `${x}×`]), state.settings.speed || 1)}</label>
    </div>
    <div class="modal-actions"><button class="btn" data-close>Cancel</button><button class="btn btn--primary" data-rp-start>${icons.play} Start</button></div>`);
}

function startRepeat() {
  const list = repeatCandidates();
  let fi = Number($('#rpFrom').value), ti = Number($('#rpTo').value);
  if (ti < fi) [fi, ti] = [ti, fi];
  const repeat = { each: Number($('#rpEach').value), loops: Number($('#rpLoops').value), gap: $('#rpGap').value };
  state.settings.repeat = repeat;
  state.settings.speed = Number($('#rpSpeed').value);
  saveSettings();
  closeModal();
  playList(list.slice(fi, ti + 1), { ...repeat, repeat: true });
}

// ---------------------------------------------------------------- mushaf page
const AR_JUZ = 'الجزء';
async function renderPage(n, focus) {
  n = Math.max(1, Math.min(PAGES, n || 1));
  if (state.page !== n) {
    stopRecitation(false);
    hideAyahMenu();
    const token = (state.pageToken = (state.pageToken || 0) + 1);
    if (!state.page) $('#view').innerHTML = '<div class="skeleton" style="height:70px"></div><div class="skeleton" style="height:640px"></div>';
    const list = ayahsOnPage(n);
    let surahs;
    try { surahs = await Promise.all([...new Set(list.map((x) => x.surah))].map(loadSurah)); }
    catch (err) { $('#view').innerHTML = `<div class="notice notice--error">${esc(err.message)}</div>`; return; }
    if (token !== state.pageToken) return;
    const bySurah = Object.fromEntries(surahs.map((x) => [x.number, x]));
    state.surah = null;
    state.page = n;
    buildPageDom(n, list, bySurah);
    renderSurahList($('#search').value);
    $('#main').scrollTop = 0;
    store.set('lastPage', n);
    store.set('lastRead', { surah: list[0].surah, ayah: list[0].ayah });
  }
  if (focus) {
    const el = ayahEl(focus.surah, focus.ayah);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }
}

function buildPageDom(n, list, bySurah) {
  const words = [];
  const tajweedOn = state.settings.tajweed !== false;
  const blocks = [];
  let text = '';
  const flush = () => { if (text) blocks.push(`<p class="m-text" lang="ar">${text}</p>`); text = ''; };
  for (const { surah, ayah } of list) {
    const S = bySurah[surah];
    const v = S.verses[ayah - 1];
    if (ayah === 1) {
      flush();
      blocks.push(`
        <div class="m-banner"><span class="m-banner-ar" lang="ar">سُورَةُ ${esc(S.name)}</span>
          <small>${surah}. ${esc(S.transliteration)} · ${S.verses.length} ayahs · ${S.type === 'meccan' ? 'Makki' : 'Madani'}</small></div>
        ${surah !== 1 && surah !== 9 ? `<div class="m-bismillah" lang="ar">${tajweedAyah(BISMILLAH).map((w) => segHtml(w.segs)).join(' ')}</div>` : ''}`);
    }
    const first = words.length;
    const spans = tajweedAyah(v.text).map((w, k) => {
      const i = words.push({ text: w.text, surah, ayah }) - 1;
      return `<span class="w${k === 0 ? ' w--first' : ''}" data-i="${i}" data-wk="${surah}:${ayah}:${k}">${segHtml(w.segs)}</span>`;
    }).join(' ');
    text += `<span class="ayah m-ayah" data-s="${surah}" data-ayah="${ayah}" data-key="${surah}:${ayah}" data-first="${first}">${spans} <button class="m-end" data-ayah-menu="${surah}:${ayah}" aria-label="Ayah ${surah}:${ayah}">${toArabicDigits(ayah)}</button></span> `;
  }
  flush();
  const f = list[0];
  const sm = surahMeta(f.surah);
  const juz = juzOf(f.surah, f.ayah);
  const hz = hizbOf(f.surah, f.ayah);
  const names = [...new Set(list.map((x) => x.surah))].map((x) => surahMeta(x).transliteration).join(', ');
  const arrow = (to, dir, label) => `<button class="m-arrow" data-page-go="${to}" ${to < 1 || to > PAGES ? 'disabled' : ''} aria-label="${label}">${dir}</button>`;
  $('#view').innerHTML = `
    <div class="m-toolbar">
      <div class="m-nav">
        ${arrow(n + 1, '‹', 'Next page')}
        <label class="m-jump">Page <input type="number" id="pageInput" min="1" max="${PAGES}" value="${n}" inputmode="numeric"><small>of ${PAGES}</small></label>
        <select id="juzSelect" aria-label="Juz">${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}" ${i + 1 === juz ? 'selected' : ''}>Juz ${i + 1}</option>`).join('')}</select>
        ${arrow(n - 1, '›', 'Previous page')}
      </div>
      <div class="m-actions">
        <button class="btn btn--primary btn--small" data-page-act="recite">${icons.mic} Recite page</button>
        <button class="btn btn--small" data-page-act="hifz">🧠 From memory</button>
        <button class="btn btn--small" data-page-act="listen">${icons.play} Listen</button>
        <button class="btn btn--small" data-repeat-open>🔁 Listen &amp; repeat</button>
        <button class="tool-toggle ${tajweedOn ? 'is-on' : ''}" data-tajweed-toggle aria-pressed="${tajweedOn}">🎨 Tajweed</button>
        <button class="tool-toggle" data-weak-toggle hidden>⚠ Weak <b></b></button>
        <a class="tool-toggle" href="#/surah/${f.surah}/${f.ayah}">☰ Ayah by ayah</a>
      </div>
    </div>
    <div class="mushaf-wrap">
      ${arrow(n + 1, '‹', 'Next page').replace('m-arrow', 'm-arrow m-side')}
      <article class="mushaf-page" aria-label="Page ${n}: ${esc(names)}">
        <header class="m-head">
          <span class="m-juz"><b lang="ar">${AR_JUZ} ${toArabicDigits(juz)}</b><small>Juz ${juz} · Hizb ${hz.hizb}${hz.quarter ? ` ${['', '¼', '½', '¾'][hz.quarter]}` : ''}</small></span>
          <span class="m-name"><b lang="ar">${esc(sm.name)}</b><small>${esc(names)}</small></span>
        </header>
        <div id="ayahs" class="m-body ${tajweedOn ? 'tajweed' : ''}">${blocks.join('')}</div>
        <footer class="m-foot"><span>${toArabicDigits(n)}</span></footer>
      </article>
      ${arrow(n - 1, '›', 'Previous page').replace('m-arrow', 'm-arrow m-side')}
    </div>
    <p class="m-hint">Tap an ayah number for its meaning, audio and notes · swipe or use ← → to turn the page</p>`;
  state.words = words;
  state.ayahStart = [];
  state.wordEls = $$('.w', $('#view'));
  applyWeak();
}

function goPage(n) {
  n = Math.round(Number(n));
  if (!n || n < 1 || n > PAGES) return;
  location.hash = `#/page/${n}`;
}

function showAyahMenu(btn) {
  hideAyahMenu();
  const [s, a] = btn.dataset.ayahMenu.split(':').map(Number);
  const menu = document.createElement('div');
  menu.className = 'tj-tip ayah-menu';
  menu.id = 'ayahMenu';
  menu.dataset.key = `${s}:${a}`;
  menu.innerHTML = `<div class="tj-tip-head"><b>${esc(surahMeta(s).transliteration)} ${s}:${a}</b><span>Page ${state.page}</span></div>
    <p class="am-tr" id="amTr"></p>
    <div class="am-actions">
      <button class="btn btn--small" data-am="listen">${icons.play} Listen</button>
      <button class="btn btn--small" data-am="recite">${icons.mic} Recite from here</button>
      <button class="btn btn--small" data-am="repeat">🔁 Repeat</button>
      <button class="btn btn--small" data-am="notes">${icons.notes} Notes &amp; tafsir</button>
      <button class="btn btn--small" data-am="copy">${icons.copy} Copy</button>
    </div>`;
  document.body.append(menu);
  loadSurah(s).then((S2) => { const v = S2.verses[a - 1]; const tr = $('#amTr'); if (tr && v) tr.textContent = state.settings.translation === 'ur' ? v.ur : v.en; }).catch(() => {});
  const r = btn.getBoundingClientRect();
  const w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2))}px`;
  menu.style.top = `${r.top - h - 10 > 70 ? r.top - h - 10 : Math.min(innerHeight - h - 10, r.bottom + 10)}px`;
}
function hideAyahMenu() { $('#ayahMenu')?.remove(); }

async function ayahMenuAction(act, key) {
  const [s, a] = key.split(':').map(Number);
  hideAyahMenu();
  if (act === 'listen') return playList([{ surah: s, ayah: a }]);
  if (act === 'recite') return startRecitation(null, { startIndex: firstWordOf(s, a) });
  if (act === 'repeat') return showRepeat({ surah: s, ayah: a }, { surah: s, ayah: a });
  if (act === 'notes') return openNotes(s, a).catch((err) => toast(err.message, 'error'));
  if (act === 'copy') {
    const v = (await loadSurah(s)).verses[a - 1];
    navigator.clipboard?.writeText(`${v.text}\n\n${v.en}\n— Quran ${s}:${a}`).then(() => toast('Ayah copied'), () => toast('Could not copy', 'error'));
  }
}

// ---------------------------------------------------------------- notes drawer
async function openNotes(surah, ayah, tab = 'notes') {
  const s = state.surah?.number === surah ? state.surah : await loadSurah(surah);
  const v = s.verses[ayah - 1];
  state.drawer = { surah, ayah, tab, lang: state.settings.notesLang, verse: v, surahName: s.transliteration };
  $('#drawerRef').textContent = `${s.transliteration} · ${surah}:${ayah}`;
  $('#drawerTitle').textContent = 'Study notes';
  $('#drawerAyah').innerHTML = `
    <p class="arabic" lang="ar">${esc(v.text)} <span class="ayah-end">﴿${toArabicDigits(ayah)}﴾</span></p>
    <p class="tr">${esc(v.en)}</p>`;
  $('#drawer').classList.add('is-open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  syncDrawerControls();
  renderDrawerBody();
}

function closeDrawer() {
  $('#drawer').classList.remove('is-open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  state.drawer = null;
}

function syncDrawerControls() {
  const d = state.drawer;
  $$('.drawer-tabs .tab').forEach((t) => t.classList.toggle('is-active', t.dataset.tab === d.tab));
  $$('#notesLang button').forEach((b) => b.classList.toggle('is-active', b.dataset.lang === d.lang));
  $('#notesLang').hidden = d.tab !== 'notes';
  $('#drawerAyah').hidden = d.tab === 'notes'; // the notebook page shows the ayah itself
}

async function renderDrawerBody() {
  const d = state.drawer;
  if (!d) return;
  const key = `${d.surah}:${d.ayah}:${d.tab}:${d.lang}`;
  const body = $('#drawerBody');
  body.dataset.key = key;
  const still = () => body.dataset.key === key && state.drawer;

  if (d.tab === 'tafsir') {
    body.innerHTML = '<div class="loading-msg"><span class="spinner"></span>Loading Tafsir Ibn Kathir…</div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const t = await api(`/api/tafsir/${d.surah}/${d.ayah}`);
      if (!still()) return;
      body.classList.remove('urdu-notes');
      body.innerHTML = `
        <div class="tafsir-src">${esc(t.source)}</div>
        ${t.coversAyahs?.length > 1 ? `<div class="notice">This commentary covers ayahs ${esc(t.coversAyahs[0])} – ${esc(t.coversAyahs[t.coversAyahs.length - 1])} together.</div>` : ''}
        <div class="tafsir-text">${t.text ? esc(t.text) : 'No commentary is listed for this ayah on its own; see the neighbouring ayahs.'}</div>`;
    } catch (err) {
      if (still()) body.innerHTML = `<div class="notice notice--error">${esc(err.message)}</div>`;
    }
    return;
  }

  body.innerHTML = `
    <div class="loading-msg"><span class="spinner"></span>Preparing notes from Tafsir Ibn Kathir…${state.notesEngine === 'ollama' ? ' The AI on your computer can take a minute.' : ''}</div>
    ${'<div class="skeleton"></div>'.repeat(4)}`;
  try {
    const r = await api(`/api/notes/${d.surah}/${d.ayah}?lang=${d.lang}`);
    if (!still()) return;
    body.innerHTML = notesHtml(r, d.verse, d.surahName);
  } catch (err) {
    if (!still()) return;
    body.classList.remove('urdu-notes');
    body.innerHTML = `
      <div class="notice notice--error">${esc(err.message)}</div>
      <p style="color:var(--muted);font-size:14px">You can still read the full classical commentary.</p>
      <button class="btn" data-tab-jump="tafsir">${icons.book} Open Tafsir Ibn Kathir</button>`;
  }
}

// Notes are drawn as a handwritten notebook page: ruled paper, coloured
// pens, sticky notes and bubbles. Each line picks its own direction and
// font, so English and Urdu can sit side by side as in a student's notebook.
const RTL_RE = /[؀-ۿ]/g;
const isRtl = (t) => ((String(t).match(RTL_RE) || []).length / Math.max(1, String(t).replace(/\s/g, '').length)) > 0.3;
const line = (t, cls = '') => `<p class="nb-line ${cls} ${isRtl(t) ? 'nb-ur' : ''}" dir="${isRtl(t) ? 'rtl' : 'ltr'}">${esc(t)}</p>`;
const HEARTS = ['pink', 'purple', 'green', 'blue', 'orange'];
const heart = (i) => `<span class="nb-heart pen-${HEARTS[i % HEARTS.length]}" style="--r:${((i * 37) % 30) - 15}deg">♡</span>`;

function notesHtml(r, v, surahName) {
  const n = r.notes;
  const ur = r.lang === 'ur';
  const H = ur
    ? { words: 'اہم الفاظ', lessons: 'یہ آیت ہمیں سکھاتی ہے', wants: 'اللہ ہم سے کیا چاہتا ہے', action: 'آج کا عمل', reflect: 'سوچیے', context: 'پس منظر', related: 'متعلقہ آیات', points: 'تفسیر ابن کثیر سے' }
    : { words: 'Key words', lessons: 'This ayah teaches us', wants: 'What Allah wants from us', action: 'Do this today', reflect: 'Think about it', context: 'Background', related: 'Read also', points: 'From Tafsir Ibn Kathir' };
  const bullets = (items, pen) => items.map((x, i) => `<div class="nb-bullet">${heart(i + (pen.length))}${line(x, `pen-${pen}`)}</div>`).join('');
  const [mainWord, ...otherWords] = n.key_words || [];

  return `
  <article class="notebook ${ur ? 'notebook--ur' : ''}">
    <div class="nb-row nb-head">
      <div class="sticky sticky--yellow tape" style="--r:-3deg">
        <div class="nb-ayat">Ayat: ${r.ayah}</div>
        <small>${esc(surahName)}</small>
      </div>
      <div class="sticky sticky--blue tape tape--right" style="--r:1.5deg">
        <div class="nb-arabic" lang="ar" dir="rtl">${esc(v.text)}</div>
        <div class="nb-ur nb-small" dir="rtl" lang="ur">${esc(v.ur)}</div>
      </div>
    </div>

    <div class="nb-bullet nb-translation">${heart(0)}${line(v.en, 'pen-pink nb-hand')}</div>

    <div class="nb-row nb-split">
      <div class="nb-col">
        ${line(n.summary, 'pen-purple')}
        ${line(n.meaning, 'pen-green')}
      </div>
      ${mainWord ? `
      <div class="nb-col nb-col--narrow">
        <div class="bubble pen-blue">
          <div class="nb-word" lang="ar" dir="rtl">${esc(mainWord.arabic)}</div>
          <div class="nb-tl">${esc(mainWord.transliteration)}</div>
          <div class="nb-arrow">↓</div>
          ${line(mainWord.meaning, 'nb-tight')}
        </div>
      </div>` : ''}
    </div>

    ${otherWords.length ? `
    <div class="nb-label pen-blue">${H.words}</div>
    <div class="nb-row nb-words">
      ${otherWords.map((w, i) => `
        <div class="bubble bubble--small pen-${['green', 'purple', 'orange'][i % 3]}" style="--r:${i % 2 ? 1.5 : -1.5}deg">
          <span class="nb-word" lang="ar" dir="rtl">${esc(w.arabic)}</span>
          <span class="nb-tl">${esc(w.transliteration)}</span>
          ${line(w.meaning, 'nb-tight')}
        </div>`).join('')}
    </div>` : ''}

    <div class="nb-row nb-split">
      ${n.lessons?.length ? `
      <div class="sticky sticky--green sticky--dotted" style="--r:-1.5deg">
        <div class="nb-label pen-ink">${H.lessons}</div>
        ${n.lessons.map((x) => line(x, 'nb-tight')).join('')}
      </div>` : ''}
      ${n.points?.length ? `
      <div class="sticky sticky--green sticky--dotted" style="--r:-1.5deg">
        <div class="nb-label pen-ink">${H.points}</div>
        ${n.points.map((x) => `<div class="nb-bullet">• ${line(x, 'nb-tight')}</div>`).join('')}
      </div>` : ''}
      <div class="nb-col nb-col--narrow">
        <div class="bubble bubble--title pen-orange" style="--r:2deg">${line(n.title, 'nb-tight')}</div>
        ${n.context ? `<div class="nb-context"><div class="nb-label pen-purple">${H.context}</div>${line(n.context, 'pen-purple nb-tight')}</div>` : ''}
      </div>
    </div>

    ${n.allah_wants?.length ? `
    <div class="nb-label pen-pink">${H.wants}</div>
    <div class="nb-checks">${n.allah_wants.map((x) => `<div class="nb-check"><span class="nb-box">✓</span>${line(x, 'pen-ink')}</div>`).join('')}</div>` : ''}

    <div class="nb-row nb-split">
      ${n.action_today ? `<div class="sticky sticky--orange tape" style="--r:1deg"><div class="nb-label pen-ink">★ ${H.action}</div>${line(n.action_today, 'nb-tight')}</div>` : ''}
      ${n.reflection ? `<div class="nb-col"><div class="nb-label pen-green">💭 ${H.reflect}</div>${line(n.reflection, 'pen-green nb-italic')}</div>` : ''}
    </div>

    ${n.reminder ? `<div class="nb-reminder">${heart(3)}<p class="nb-line pen-orange nb-hand ${isRtl(n.reminder) ? 'nb-ur' : ''}" dir="${isRtl(n.reminder) ? 'rtl' : 'ltr'}"><span class="nb-mark">${esc(n.reminder)}</span></p>${heart(1)}</div>` : ''}

    ${n.related_ayahs?.length ? `
    <div class="nb-label pen-blue">${H.related}</div>
    <div class="nb-row nb-related">${n.related_ayahs.map((x, i) => `
      <button class="washi washi--${i % 3}" data-ref="${esc(x.ref)}"><b>${esc(x.ref)}</b> ${esc(x.why)}</button>`).join('')}</div>` : ''}

    <div class="nb-sign">— Noor</div>
  </article>
  <div class="source-note">
    ${esc(n.source_note)}<br>
    ${r.kind === 'free'
      ? `Free notes, made without AI from the tafsir's own words.${r.notice ? ` (${esc(r.notice)})` : ''} For notes with lessons, “what Allah wants from us” and an action for today, you can install a free AI on your computer – <a href="#" data-help="free-ai">see how</a>.`
      : `AI-generated study notes${r.engine === 'ollama' ? ` (${esc(r.model)}, running on your computer)` : ''}${r.tafsir ? ` based on ${esc(r.tafsir.source)}` : ''}. They are an aid to understanding, not a substitute for a qualified scholar.`}
  </div>`;
}

// ---------------------------------------------------------------- maqam
// Three listeners can feed the detector: your voice while reciting (alongside
// the speech recogniser), the reciter's audio while listening, and the
// stand-alone detector in the maqam panel.
const maqamOn = () => state.settings.maqam !== false && MaqamListener.supported;

function startMaqamRecite() {
  const chip = $('#maqamChip');
  chip.hidden = !maqamOn() || !MaqamListener.micSupported;
  if (chip.hidden) return;
  stopMaqamSolo();
  const l = new MaqamListener();
  state.maqam.recite = l;
  paintMaqamChip(null);
  l.addEventListener('update', (e) => { paintMaqamChip(e.detail); onMaqamUpdate('recite', e.detail); });
  l.addEventListener('pitch', (e) => onMaqamPitch('recite', e.detail));
  l.useMic().catch(() => { chip.hidden = true; state.maqam.recite = null; });
}

function stopMaqamRecite() {
  const l = state.maqam.recite;
  $('#maqamChip').hidden = true;
  if (!l) return null;
  l.stop();
  state.maqam.recite = null;
  const res = l.result();
  state.maqam.last = { source: 'recite', result: res };
  return maqamBrief(res);
}

function maqamBrief(res) {
  if (!res?.ready) return null;
  const t = res.ranked[0];
  return { id: t.id, name: t.name, arabic: t.arabic, tonicName: t.tonicName, confidence: confidenceLabel(res.confidence) };
}

function paintMaqamChip(res) {
  const chip = $('#maqamChip');
  chip.querySelector('b').textContent = shortLabel(res);
  chip.classList.toggle('is-ready', !!res?.ready);
}

function startMaqamAudio() {
  if (!maqamOn()) return;
  const key = `${state.playing?.surah}|${state.settings.reciter}`;
  const cur = state.maqam.audio;
  if (cur?.active && state.maqam.audioKey === key) return; // still running (next ayah)
  cur?.stop();
  try {
    // Same surah and reciter: keep what was already heard.
    const l = new MaqamListener(state.maqam.audioKey === key && cur ? { analyzer: cur.analyzer } : {});
    l.useElement(audio());
    state.maqam.audio = l;
    state.maqam.audioKey = key;
    l.addEventListener('update', (e) => { paintMaqamPill(e.detail); onMaqamUpdate('audio', e.detail); });
    l.addEventListener('pitch', (e) => onMaqamPitch('audio', e.detail));
    paintMaqamPill(l.result());
    $('#maqamPill').hidden = false;
  } catch (err) {
    console.warn('Maqam detection unavailable for audio:', err);
  }
}

function stopMaqamAudio() {
  const l = state.maqam.audio;
  $('#maqamPill').hidden = true;
  if (!l?.active) return;
  l.stop();
  state.maqam.last = { source: 'audio', result: l.result() };
}

function paintMaqamPill(res) {
  const who = reciterName();
  $('#maqamPillText').textContent = res?.ready ? `${who} · ${shortLabel(res)}` : `${who} · detecting maqam…`;
  $('#maqamPill').classList.toggle('is-ready', !!res?.ready);
}

function startMaqamSolo() {
  if (!MaqamListener.micSupported) return toast('This browser cannot use the microphone.', 'error');
  stopMaqamSolo();
  const l = new MaqamListener();
  state.maqam.solo = l;
  state.maqam.panel = 'solo';
  l.addEventListener('update', (e) => onMaqamUpdate('solo', e.detail));
  l.addEventListener('pitch', (e) => onMaqamPitch('solo', e.detail));
  renderMaqamPanel();
  l.useMic().then(() => renderMaqamPanel()).catch(() => {
    state.maqam.solo = null;
    toast('Microphone access was blocked. Allow it in the address bar and try again.', 'error');
    renderMaqamPanel();
  });
}

function stopMaqamSolo() {
  const l = state.maqam.solo;
  if (!l) return;
  l.stop();
  state.maqam.solo = null;
  state.maqam.last = { source: 'solo', result: l.result() };
}

// Which listener the panel shows: the one asked for, else whatever is running.
function panelListener(source) {
  if (source === 'last') return null;
  if (source && state.maqam[source]) return state.maqam[source];
  return state.maqam.recite || (state.maqam.audio?.active ? state.maqam.audio : null) || state.maqam.solo;
}

function openMaqamPanel(source) {
  if (!MaqamListener.supported) return toast('This browser does not support audio analysis.', 'error');
  let panel = source;
  if (!source || source === 'solo') {
    panel = state.maqam.recite ? 'recite' : state.maqam.audio?.active ? 'audio' : 'solo';
  }
  showModal('<div class="mq" id="mqPanel"></div>');
  state.maqam.panel = panel;
  renderMaqamPanel();
}

function renderMaqamPanel() {
  const panel = state.maqam.panel;
  const el = $('#mqPanel');
  if (!panel || !el) return;
  const l = panelListener(panel);
  const last = state.maqam.last;
  const res = l ? l.result() : panel === 'last' || (panel === 'solo' && last?.source === 'solo') ? last?.result : null;
  const sourceText = {
    recite: 'Listening to your recitation',
    audio: `Listening to ${esc(reciterName())}`,
    solo: state.maqam.solo ? 'Listening to your voice through the microphone' : 'Recite or play a recitation near your microphone, and Noor will tell you its maqam.',
    last: 'From your last recitation',
  }[panel];
  const listening = !!l?.active;
  el.innerHTML = `
    <div class="drawer-kicker">Maqam detector</div>
    <h2>${listening ? 'Which maqam is this?' : 'Find the maqam'}</h2>
    <p class="sub">${listening ? '<span class="live-dot"></span>' : ''}${sourceText}</p>
    <div id="mqLive">${res || listening ? liveHtml(res, { listening }) : ''}</div>
    <p class="mq-note">Worked out from the pitch of the voice: the notes used, the distances between them (including quarter tones), and the note each phrase comes to rest on. Reciters often move between maqamat within a surah; this shows the main maqam of roughly the last minute. Works best with one voice and little background noise.</p>
    <div class="modal-actions">
      ${panel === 'solo' || panel === 'last' ? (state.maqam.solo
        ? '<button class="btn" data-mq="stop">Stop listening</button>'
        : `<button class="btn btn--primary" data-mq="start">${icons.mic} ${res ? 'Listen again' : 'Start listening'}</button>`) : ''}
      <button class="btn ${panel === 'solo' && !state.maqam.solo ? '' : 'btn--primary'}" data-close>Done</button>
    </div>`;
}

function onMaqamUpdate(source, res) {
  if (state.maqam.panel !== source || $('#modal').hidden) return;
  const live = $('#mqLive');
  if (live) live.innerHTML = liveHtml(res, { listening: true });
}

// Moves the 'now' dot along the pitch chart.
function onMaqamPitch(source, p) {
  if (state.maqam.panel !== source) return;
  const dot = $('#mqDot');
  if (!dot) return;
  dot.setAttribute('cx', p ? pitchX(p.cents, Number(dot.dataset.tonic)).toFixed(1) : -20);
}

function showFreeAiHelp() {
  showModal(`
    <h2>Free AI notes on your own computer</h2>
    <p class="sub">No key, no payment, and nothing leaves your computer.</p>
    <ol class="steps">
      <li>Download and install <b>Ollama</b> from <b>ollama.com</b> (Windows, Mac or Linux).</li>
      <li>Open PowerShell and run <code>ollama pull qwen2.5:7b</code>. It downloads about 4.7 GB once. On a slower computer, use <code>qwen2.5:3b</code> instead.</li>
      <li>Restart Noor (<code>npm start</code>). It finds Ollama by itself, and the notes then include lessons, “what Allah wants from us” and more.</li>
    </ol>
    <p class="mq-note">Notes from a small local model are good but less polished than the paid Claude notes, and Urdu is weaker. The full Tafsir Ibn Kathir is always one tab away to check them.</p>
    <div class="modal-actions"><button class="btn btn--primary" data-close>OK</button></div>`);
}

// ---------------------------------------------------------------- recite anywhere
// Recite any ayah from memory; Noor finds where it is in the Quran, opens that
// surah and carries on following from there.
function reciteAnywhere() {
  const engine = pickEngine();
  if (!engine) return showAsrSetup(true);
  stopRecitation(false);
  stopAudio();
  showModal(`
    <div class="anywhere">
      <div class="mic mic--big"><span class="mic-ring"></span>${icons.mic}</div>
      <h2>Recite any ayah</h2>
      <p class="sub">Start anywhere in the Quran. After a few words Noor finds the surah and ayah and follows you from there.</p>
      <div class="heard heard--big" id="anyHeard" dir="rtl" lang="ar"></div>
      <div id="anyMsg" class="mq-note"></div>
      <div class="modal-actions"><button class="btn" data-close>Cancel</button></div>
    </div>`);
  const tracker = engine === 'quran' ? new QuranAsrTracker() : new SpeechTracker({ lang: 'ar-SA' });
  state.anywhere = tracker;
  let text = '', tries = 0;
  const cancel = () => { if (state.anywhere === tracker) { state.anywhere = null; tracker.stop(); } };
  state.onModalClose = cancel;
  tracker.addEventListener('interim', (e) => { if (e.detail) $('#anyHeard') && ($('#anyHeard').textContent = `${text} ${e.detail}`); });
  tracker.addEventListener('error', (e) => { toast(e.detail.message, 'error'); });
  tracker.addEventListener('final', async (e) => {
    text = `${text} ${e.detail}`.trim();
    if ($('#anyHeard')) $('#anyHeard').textContent = text;
    let r;
    try {
      const res = await fetch('/api/locate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
      r = await res.json();
    } catch { return; }
    if (state.anywhere !== tracker) return;
    if (r.surah && r.matched >= 3) {
      state.anywhere = null;
      state.onModalClose = null;
      tracker.stop();
      closeModal();
      const name = state.surahs[r.surah - 1]?.transliteration || '';
      const also = r.alternatives?.length ? ` (the same words also appear in ${r.alternatives.slice(0, 3).map((x) => `${x.surah}:${x.ayah}`).join(', ')})` : '';
      toast(`Found: ${name} ${r.surah}:${r.ayah}${also}`);
      state.pendingStart = { surah: r.surah, ayah: r.ayah, text, opts: { status: `Found ${name} ${r.surah}:${r.ayah} – keep reciting` } };
      const target = `#/surah/${r.surah}/${r.ayah}`;
      if (location.hash === target) renderSurah(r.surah, r.ayah);
      else location.hash = target;
    } else if (++tries >= 4 && $('#anyMsg')) {
      $('#anyMsg').textContent = 'Not found yet – keep reciting a little more, a bit closer to the microphone.';
    }
  });
  tracker.start();
}

// ---------------------------------------------------------------- Quran speech model
async function refreshAsr() {
  try { state.asr = await api('/api/asr/status'); } catch { state.asr = null; }
  return state.asr;
}

const mb = (n) => `${Math.round(n / 1e6)} MB`;
function asrSetupHtml(st, needed) {
  const stateLine = !st ? '<div class="notice notice--error">Could not reach the Noor server.</div>'
    : st.downloading ? `
      <div class="dl"><div class="dl-bar"><i style="width:${st.progress?.total ? Math.round((st.progress.done / st.progress.total) * 100) : 3}%"></i></div>
      <small>Downloading ${esc(st.progress?.file || '')} · ${mb(st.progress?.done || 0)}${st.progress?.total ? ` of ${mb(st.progress.total)}` : ''}</small></div>`
    : st.installed && st.runtime ? `<div class="notice notice--ok">✓ Installed and ready. Recitation checking now uses the Quran model.</div>`
    : st.installed && !st.runtime ? `<div class="notice">The model is downloaded, but the speech runtime is missing. Stop Noor (Ctrl + C) and run <code>npm install</code> in the quran-app folder, then <code>npm start</code>.</div>`
    : '';
  return `
    <div class="drawer-kicker">Precise recitation checking</div>
    <h2>Quran speech model</h2>
    <p class="sub">${needed && !SpeechTracker.supported ? 'This browser has no speech recognition of its own. ' : ''}A free speech model trained on Quran recitation, running on your own computer. It hears Quranic words far more exactly than the browser's general Arabic recogniser, so wrong and skipped words are caught much more reliably. It works in every browser and your voice never leaves your computer.</p>
    <ul class="steps">
      <li>One download of about 110 MB (from Hugging Face).</li>
      <li>Fine on most laptops; each phrase takes well under a second to check.</li>
      <li>Checks words and letters. It does not judge harakat or tajweed – no app can do that reliably yet.</li>
    </ul>
    ${st?.error ? `<div class="notice notice--error">${esc(st.error)}</div>` : ''}
    ${st && !st.runtime && !st.installed ? `<div class="notice">First, the speech runtime is needed: stop Noor (Ctrl + C), run <code>npm install</code> in the quran-app folder, then <code>npm start</code>.</div>` : ''}
    ${stateLine}
    <div class="modal-actions">
      ${st?.installed ? '<button class="btn" data-asr="remove">Remove model</button>' : ''}
      ${st && !st.installed && !st.downloading ? `<button class="btn btn--primary" data-asr="download" ${st.runtime ? '' : 'disabled'}>Download model (110 MB)</button>` : ''}
      ${needed && SpeechTracker.supported && !(st?.installed && st?.runtime) ? '<button class="btn" data-asr="browser">Use browser recognition for now</button>' : ''}
      <button class="btn ${st?.installed ? 'btn--primary' : ''}" data-close>${st?.installed ? 'Done' : 'Close'}</button>
    </div>`;
}

async function showAsrSetup(needed = false) {
  showModal('<div id="asrSetup"><div class="loading-msg"><span class="spinner"></span>Checking…</div></div>');
  state.asrSetupNeeded = needed;
  const paint = async () => {
    const el = $('#asrSetup');
    if (!el) return clearInterval(state.asrPoll);
    const st = await refreshAsr();
    if (!$('#asrSetup')) return;
    el.innerHTML = asrSetupHtml(st, needed);
    if (!st?.downloading) clearInterval(state.asrPoll), (state.asrPoll = null);
  };
  await paint();
  if (state.asr?.downloading && !state.asrPoll) state.asrPoll = setInterval(paint, 700);
  state.asrPaint = paint;
}

async function asrAction(act) {
  if (act === 'download') {
    await fetch('/api/asr/download', { method: 'POST' });
    clearInterval(state.asrPoll);
    state.asrPoll = setInterval(state.asrPaint, 700);
    state.asrPaint();
  } else if (act === 'remove') {
    await fetch('/api/asr/remove', { method: 'POST' });
    state.asrPaint();
  } else if (act === 'browser') {
    state.settings.engine = 'browser';
    saveSettings();
    closeModal();
    toast('Using the browser\'s speech recognition. You can switch in Settings.');
  }
}

// ---------------------------------------------------------------- modal
function showModal(html) {
  const prev = state.onModalClose;
  state.onModalClose = null;
  prev?.();
  if (state.maqam.panel === 'solo') stopMaqamSolo();
  state.maqam.panel = null;
  $('#modalCard').innerHTML = html;
  $('#modal').hidden = false;
}
function closeModal() {
  $('#modal').hidden = true;
  const onClose = state.onModalClose;
  state.onModalClose = null;
  onClose?.();
  if (state.maqam.panel) {
    if (state.maqam.panel === 'solo') stopMaqamSolo();
    state.maqam.panel = null;
  }
}

function showSettings() {
  const s = state.settings;
  const opt = (v, label, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${label}</option>`;
  showModal(`
    <h2>Settings</h2>
    <p class="sub">Saved on this device.</p>
    <div class="field"><label for="setTr">Translation</label>
      <select id="setTr" data-set="translation">${opt('en', 'English', s.translation)}${opt('ur', 'اردو Urdu', s.translation)}${opt('both', 'Both', s.translation)}${opt('none', 'None', s.translation)}</select></div>
    <div class="field"><label for="setTl">Transliteration<small>Latin-script pronunciation under each ayah</small></label>
      <select id="setTl" data-set="transliteration">${opt('false', 'Off', s.transliteration)}${opt('true', 'On', s.transliteration)}</select></div>
    <div class="field"><label for="setNl">Notes language</label>
      <select id="setNl" data-set="notesLang">${opt('mix', 'English + اردو', s.notesLang)}${opt('en', 'English', s.notesLang)}${opt('ur', 'اردو Urdu', s.notesLang)}</select></div>
    <div class="field"><label for="setHd">Hint after a pause of<small>How long to wait before showing the next word</small></label>
      <select id="setHd" data-set="hintDelay">${[3, 4, 5, 7, 10].map((x) => opt(x, `${x} seconds`, s.hintDelay)).join('')}</select></div>
    <div class="field"><label for="setFs">Arabic text size</label>
      <input id="setFs" type="range" min="24" max="52" step="2" value="${s.fontSize}" data-set="fontSize"></div>
    <div class="field"><label for="setRc">Reciter for listening</label>
      <select id="setRc" data-set="reciter">${state.reciters.map((r) => opt(r.id, `${esc(r.name)} · ${esc(r.arabic)}`, s.reciter)).join('')}</select></div>
    <div class="field"><label for="setEn">Recitation checking<small>${state.asr?.installed && state.asr?.runtime ? 'Quran model installed ✓' : 'Quran model not installed'} · <a href="#" data-open-asr>set up</a></small></label>
      <select id="setEn" data-set="engine">${opt('auto', 'Best available', s.engine)}${opt('quran', 'Quran model (precise)', s.engine)}${opt('browser', 'Browser speech (Chrome/Edge)', s.engine)}</select></div>
    <div class="field"><label for="setSt">Strictness<small>How exactly each word must match</small></label>
      <select id="setSt" data-set="strictness">${opt('gentle', 'Gentle (beginners)', s.strictness)}${opt('normal', 'Normal', s.strictness)}${opt('strict', 'Strict (huffaz, exams)', s.strictness)}</select></div>
    <div class="field"><label for="setMq">Maqam detection<small>Shows the maqam while you recite or listen</small></label>
      <select id="setMq" data-set="maqam">${opt('true', 'On', s.maqam)}${opt('false', 'Off', s.maqam)}</select></div>
    <div class="field"><label for="setTh">Theme</label>
      <select id="setTh" data-set="theme">${opt('auto', 'Match device', s.theme)}${opt('light', 'Light', s.theme)}${opt('dark', 'Dark', s.theme)}</select></div>
    <div class="modal-actions"><button class="btn btn--primary" data-close>Done</button></div>`);
}

// ---------------------------------------------------------------- routing
function route() {
  const m = location.hash.match(/^#\/surah\/(\d+)(?:\/(\d+))?/);
  const pg = location.hash.match(/^#\/page\/(\d+)(?:\/(\d+):(\d+))?/);
  closeSidebar();
  hideAyahMenu();
  hideTajweedTip();
  if (m) renderSurah(Number(m[1]), m[2] ? Number(m[2]) : null);
  else if (pg) renderPage(Number(pg[1]), pg[2] ? { surah: Number(pg[2]), ayah: Number(pg[3]) } : null);
  else renderHome();
}

function goToRef(ref) {
  const pm = String(ref).match(/^\s*(?:p|pg|page|صفحة)\s*\.?\s*(\d{1,3})\s*$/i);
  if (pm) {
    const n = Number(pm[1]);
    if (n < 1 || n > PAGES) { toast(`The mushaf has ${PAGES} pages.`, 'error'); return true; }
    $('#search').value = '';
    renderSurahList();
    goPage(n);
    return true;
  }
  const m = String(ref).match(/^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/);
  if (!m) return false;
  const s = Number(m[1]), a = Number(m[2]);
  const surah = state.surahs[s - 1];
  if (!surah || a < 1 || a > surah.verses) { toast('That ayah does not exist.', 'error'); return true; }
  location.hash = `#/surah/${s}/${a}`;
  return true;
}

// ---------------------------------------------------------------- events
function bindEvents() {
  window.addEventListener('hashchange', route);
  $('#search').addEventListener('input', (e) => renderSurahList(e.target.value));
  $('#search').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (goToRef(e.target.value)) return;
    const first = $('#surahList .surah-item');
    if (first) location.hash = first.getAttribute('href');
  });
  $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.add('is-open'); $('#scrim').classList.add('is-open'); });
  $('#scrim').addEventListener('click', closeSidebar);
  $('#themeBtn').addEventListener('click', () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark'
      || (state.settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    state.settings.theme = dark ? 'light' : 'dark';
    saveSettings();
  });
  $('#settingsBtn').addEventListener('click', showSettings);
  $('#maqamBtn').addEventListener('click', () => openMaqamPanel());
  $('#maqamChip').addEventListener('click', () => openMaqamPanel('recite'));
  $('#maqamPill').addEventListener('click', () => openMaqamPanel('audio'));

  $('#view').addEventListener('click', (e) => {
    const mq = e.target.closest('[data-mq-open]');
    if (mq) return openMaqamPanel(mq.dataset.mqOpen);
    if (e.target.closest('[data-anywhere]')) return reciteAnywhere();
    const rev = e.target.closest('[data-revise]');
    if (rev) {
      const [s, from, to] = rev.dataset.revise.split(':').map(Number);
      state.pendingStart = { surah: s, ayah: from, opts: { mode: 'hifz', to, status: `Revision · recite ayah ${from}${to > from ? `–${to}` : ''} from memory` } };
      location.hash = `#/surah/${s}/${from}`;
      return;
    }
    const hero = e.target.closest('[data-hero]');
    if (hero) {
      if (hero.dataset.hero === 'recite') startRecitation(1);
      else if (hero.dataset.hero === 'hifz') showHifzTest();
      else playAyah(1, true);
      return;
    }
    if (e.target.closest('[data-tajweed-toggle]')) return setTajweed(state.settings.tajweed === false);
    if (e.target.closest('[data-repeat-open]')) return showRepeat();
    const go = e.target.closest('[data-page-go]');
    if (go) return goPage(go.dataset.pageGo);
    const menuBtn = e.target.closest('[data-ayah-menu]');
    if (menuBtn) { if (!state.session) showAyahMenu(menuBtn); return; }
    const pa = e.target.closest('[data-page-act]');
    if (pa) {
      const act = pa.dataset.pageAct;
      if (act === 'recite') startRecitation(null, { startIndex: 0, status: `Recite page ${state.page}` });
      else if (act === 'hifz') startRecitation(null, { startIndex: 0, mode: 'hifz', status: `Page ${state.page} from memory · the text appears as you recite` });
      else if (act === 'listen') playList(ayahsOnPage(state.page));
      return;
    }
    const chip = e.target.closest('[data-tj-focus]');
    if (chip) return focusRule(chip.dataset.tjFocus);
    if (e.target.closest('[data-weak-toggle]')) {
      const on = $('#ayahs').classList.toggle('show-weak');
      $('[data-weak-toggle]').classList.toggle('is-on', on);
      if (on) $('#ayahs .w--weak')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const tj = e.target.closest('.tj');
    if (tj && !state.session && state.settings.tajweed !== false && !e.target.closest('[data-act]')) return showTajweedTip(tj);
    const act = e.target.closest('[data-act]');
    if (!act) return;
    const ayah = Number(act.closest('.ayah').dataset.ayah);
    const v = state.surah.verses[ayah - 1];
    switch (act.dataset.act) {
      case 'play': playAyah(ayah, false); break;
      case 'recite': startRecitation(ayah); break;
      case 'notes': openNotes(state.surah.number, ayah); break;
      case 'copy':
        navigator.clipboard?.writeText(`${v.text}\n\n${v.en}\n— Quran ${state.surah.number}:${ayah}`)
          .then(() => toast('Ayah copied'), () => toast('Could not copy', 'error'));
        break;
    }
  });

  $('#stopBtn').addEventListener('click', () => stopRecitation(true));
  $('#micBtn').addEventListener('click', () => stopRecitation(true));
  $('#hifzToggle').addEventListener('change', () => { applyHifzView(); markAhead(); });
  document.addEventListener('click', (e) => {
    const am = e.target.closest('[data-am]');
    if (am) { ayahMenuAction(am.dataset.am, am.closest('#ayahMenu').dataset.key); return; }
    if (!e.target.closest('#ayahMenu') && !e.target.closest('[data-ayah-menu]')) hideAyahMenu();
    const play = e.target.closest('[data-tip-play]');
    if (play) { playAyah(Number(play.dataset.tipPlay), false); return; }
    if (!e.target.closest('.tj') && !e.target.closest('#tjTip')) hideTajweedTip();
  });
  $('#main').addEventListener('scroll', () => { hideTajweedTip(); hideAyahMenu(); }, { passive: true });
  $('#playerBar').addEventListener('click', (e) => { const b = e.target.closest('[data-pb]'); if (b) playerAction(b.dataset.pb); });
  audio().addEventListener('play', renderPlayerBar);
  audio().addEventListener('pause', renderPlayerBar);
  $('#view').addEventListener('change', (e) => {
    if (e.target.id === 'pageInput') goPage(e.target.value);
    if (e.target.id === 'juzSelect') goPage(juzFirstPage(Number(e.target.value)));
  });
  $('#view').addEventListener('keydown', (e) => { if (e.target.id === 'pageInput' && e.key === 'Enter') goPage(e.target.value); });
  // Turning pages: a right-to-left book, so the next page is to the left.
  let touch = null;
  $('#view').addEventListener('touchstart', (e) => { touch = state.page && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  $('#view').addEventListener('touchend', (e) => {
    if (!touch || !state.page || state.session) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 60) goPage(state.page + (dx > 0 ? 1 : -1));
  }, { passive: true });

  $('#view').addEventListener('change', (e) => {
    if (e.target.id !== 'heroReciter') return;
    state.settings.reciter = e.target.value;
    saveSettings();
    if (state.player) playCurrent(); // restart this ayah with the new voice
    toast(`Reciter: ${reciterName()}`);
  });
  audio().addEventListener('error', () => {
    if (!state.playing) return;
    toast(`${reciterName()}'s audio could not be loaded for this ayah. Try another reciter.`, 'error');
    stopAudio();
  });
  audio().addEventListener('ended', onAudioEnded);

  $('#drawerClose').addEventListener('click', closeDrawer);
  $('.drawer-tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (t && state.drawer) { state.drawer.tab = t.dataset.tab; syncDrawerControls(); renderDrawerBody(); }
  });
  $('#notesLang').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-lang]');
    if (b && state.drawer) {
      state.drawer.lang = b.dataset.lang;
      state.settings.notesLang = b.dataset.lang;
      store.set('settings', state.settings);
      syncDrawerControls();
      renderDrawerBody();
    }
  });
  $('#drawerBody').addEventListener('click', (e) => {
    const rel = e.target.closest('[data-ref]');
    if (rel) {
      const [s, a] = rel.dataset.ref.split(':').map(Number);
      if (s && a) { goToRef(`${s}:${a}`); openNotes(s, a).catch((err) => toast(err.message, 'error')); }
      return;
    }
    if (e.target.closest('[data-help="free-ai"]')) { e.preventDefault(); return showFreeAiHelp(); }
    const jump = e.target.closest('[data-tab-jump]');
    if (jump && state.drawer) { state.drawer.tab = jump.dataset.tabJump; syncDrawerControls(); renderDrawerBody(); }
  });

  $('#modal').addEventListener('click', (e) => {
    if (e.target === $('#modal') || e.target.closest('[data-close]')) return closeModal();
    const asrBtn = e.target.closest('[data-asr]');
    if (asrBtn) return asrAction(asrBtn.dataset.asr);
    if (e.target.closest('[data-open-asr]')) { e.preventDefault(); return showAsrSetup(); }
    const mqOpen = e.target.closest('[data-mq-open]');
    if (mqOpen) return openMaqamPanel(mqOpen.dataset.mqOpen);
    const mqAct = e.target.closest('[data-mq]');
    if (mqAct) {
      if (mqAct.dataset.mq === 'start') startMaqamSolo();
      else if (mqAct.dataset.mq === 'stop') { stopMaqamSolo(); renderMaqamPanel(); }
      return;
    }
    if (e.target.closest('[data-hz-start]')) return startHifzTest();
    if (e.target.closest('[data-rp-start]')) return startRepeat();
    const all = e.target.closest('[data-hz-all]');
    if (all) { $('#hzFrom').value = 1; $('#hzTo').value = all.dataset.hzAll; return; }
    const again = e.target.closest('[data-again]');
    if (again) { closeModal(); const i = Number(again.dataset.again); state.wordEls[i]?.scrollIntoView({ block: 'center' }); startRecitation(null, { startIndex: i }); return; }
    const go = e.target.closest('[data-goto]');
    if (go) {
      closeModal();
      const el = state.wordEls[Number(go.dataset.goto)];
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    }
  });
  $('#modal').addEventListener('change', (e) => {
    const key = e.target.dataset.set;
    if (!key) return;
    let val = e.target.value;
    if (key === 'hintDelay' || key === 'fontSize') val = Number(val);
    if (key === 'transliteration' || key === 'maqam') val = val === 'true';
    state.settings[key] = val;
    saveSettings();
    if ((key === 'translation' || key === 'transliteration') && state.surah && !state.session) {
      buildSurahDom(state.surah);
    }
  });
  $('#modal').addEventListener('input', (e) => {
    if (e.target.dataset.set === 'fontSize') document.documentElement.style.setProperty('--quran-size', `${e.target.value}px`);
  });

  document.addEventListener('keydown', (e) => {
    if (state.page && !state.session && $('#modal').hidden && !e.target.closest('input, select, textarea') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      goPage(state.page + (e.key === 'ArrowLeft' ? 1 : -1));
      return;
    }
    if (e.key === 'Escape') {
      if ($('#tjTip') || $('#ayahMenu')) { hideTajweedTip(); hideAyahMenu(); }
      else if (!$('#modal').hidden) closeModal();
      else if (state.drawer) closeDrawer();
      else if (state.session) stopRecitation(true);
    }
  });
}

// ---------------------------------------------------------------- boot
async function boot() {
  applySettings();
  bindEvents();
  try {
    const [surahs, health, reciters] = await Promise.all([api('/api/surahs'), api('/api/health').catch(() => ({ ai: false })), api('/api/reciters').catch(() => [])]);
    state.surahs = surahs;
    state.reciters = reciters;
    if (reciters.length && !reciters.some((r) => r.id === state.settings.reciter)) state.settings.reciter = reciters[0].id;
    state.ai = health.ai;
    state.notesEngine = health.notesEngine;
    refreshAsr();
  } catch (err) {
    $('#view').innerHTML = `<div class="notice notice--error">Could not reach the Noor server: ${esc(err.message)}</div>`;
    return;
  }
  renderSurahList();
  route();
}

boot();
