// HTML for the maqam detector: the headline, the live panel and the pitch chart.
import { BY_ID, steps } from './templates.js';
import { BINS, confidenceLabel } from './analyzer.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mod = (n, m) => ((n % m) + m) % m;

// Short text for chips: "Hijaz on D3" or "Listening… 4/8 s".
export function shortLabel(res) {
  if (!res) return 'Maqam…';
  if (!res.ready) return `Maqam… ${Math.min(res.needSeconds, Math.floor(res.voicedSeconds))}/${res.needSeconds}s`;
  const top = res.ranked[0];
  return `${top.name} on ${top.tonicName}${res.confidence < 0.3 ? '?' : ''}`;
}

// Relative likelihood of each maqam from the scores (softmax).
export function shares(ranked, n = 4) {
  if (!ranked?.length) return [];
  const best = ranked[0].score;
  const w = ranked.map((r) => Math.exp((r.score - best) / 0.02));
  const sum = w.reduce((a, b) => a + b, 0);
  return ranked.slice(0, n).map((r, i) => ({ ...r, share: w[i] / sum }));
}

const W = 560, H = 150, TOP = 26, BOTTOM = 124;
export const pitchX = (cents, tonicPc) => (mod(cents - tonicPc, 1200) / 1200) * W;

// The notes the reciter used (one octave from the tonic), with the detected
// maqam's scale marked on top.
export function histogramSvg(res) {
  const top = res.ranked[0];
  const maqam = BY_ID[top.id];
  const pts = res.histogram.map((v, i) => [pitchX(i * (1200 / BINS), top.tonicPc), BOTTOM - v * (BOTTOM - TOP)]).sort((a, b) => a[0] - b[0]);
  const area = `M0 ${BOTTOM} ${pts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')} L${W} ${BOTTOM} Z`;
  const main = maqam.degrees.filter(([, w]) => w > 0.3).map(([c]) => c).sort((a, b) => a - b);
  const stepNames = steps(maqam);
  const marks = [...main, 1200].map((c, i) => {
    const x = Math.min(W - 1, (c / 1200) * W);
    const label = i === 0 ? 'tonic' : i === main.length ? 'octave' : String(i + 1);
    const step = i > 0 ? `<text class="mq-step" x="${((main[i - 1] / 1200) * W + x) / 2}" y="${BOTTOM + 20}">${stepNames[i - 1]}</text>` : '';
    return `<line class="mq-deg${i === 0 ? ' mq-deg--tonic' : ''}" x1="${x}" x2="${x}" y1="${TOP - 4}" y2="${BOTTOM}"/>
      <text class="mq-deg-label" x="${Math.max(16, Math.min(W - 18, x))}" y="${TOP - 10}">${label}</text>${step}`;
  }).join('');
  return `<svg class="mq-chart" viewBox="0 -4 ${W} ${H + 8}" role="img" aria-label="Pitch chart: the notes heard, with the ${esc(maqam.name)} scale marked">
    <path class="mq-area" d="${area}"/>
    ${marks}
    <circle class="mq-dot" id="mqDot" data-tonic="${top.tonicPc}" r="6" cx="-20" cy="${BOTTOM - 8}"/>
  </svg>`;
}

export function liveHtml(res, { listening = true } = {}) {
  if (!res || !res.ready) {
    const heard = res ? Math.min(res.needSeconds, res.voicedSeconds) : 0;
    const need = res?.needSeconds || 8;
    return `
      <div class="mq-wait">
        <div class="ring mq-ring" style="--p:${Math.round((heard / need) * 100)}"><span>🎵</span></div>
        <div>
          <b>${listening ? 'Listening…' : 'Not enough heard yet'}</b>
          <p>${listening ? `Recite a few ayahs in your usual style and hold your notes. A first estimate comes after about ${need} seconds of voice (${Math.floor(heard)}s so far).` : 'Start listening and recite for a little longer.'}</p>
        </div>
      </div>`;
  }
  const top = res.ranked[0];
  const maqam = BY_ID[top.id];
  const conf = confidenceLabel(res.confidence);
  return `
    <div class="mq-hero">
      <div class="mq-ar" lang="ar" dir="rtl">مقام ${esc(maqam.arabic)}</div>
      <div class="mq-name">${esc(maqam.name)} <span>on ${esc(top.tonicName)} · ${Math.round(top.tonicHz)} Hz</span></div>
      <span class="mq-conf mq-conf--${conf.replace(' ', '-')}">${conf}</span>
      <p class="mq-feel">${esc(maqam.feel)}</p>
      <div class="mq-steps" title="Steps between the notes of the scale (1 = whole tone, ½ = semitone, ¾ = three-quarter tone)">
        ${steps(maqam).map((s) => `<span>${s}</span>`).join('')}
      </div>
    </div>
    <h3 class="mq-h">Notes you used</h3>
    ${histogramSvg(res)}
    <h3 class="mq-h">Top matches</h3>
    <div class="mq-bars">
      ${shares(res.ranked).map((r) => `
        <div class="mq-bar"><span>${esc(r.name)} <small>on ${esc(r.tonicName)}</small></span>
          <i style="--w:${Math.max(2, Math.round(r.share * 100))}%"></i><b>${Math.round(r.share * 100)}%</b></div>`).join('')}
    </div>`;
}
