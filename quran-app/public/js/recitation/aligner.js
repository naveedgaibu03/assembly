// Aligns what the reciter said against the expected mushaf words.
//
// A global-on-the-heard-side / free-end-on-the-expected-side dynamic
// programming alignment (Needleman–Wunsch variant). Each heard word is either
// matched to an expected word, a wrong word in its place (substitution), or an
// extra word (repetition / noise). Expected words passed over are "skipped".
// Expected words after the last aligned one are simply not recited yet.

import { similarity } from './arabic.js';

export const SCORE = {
  exact: 2,      // same word
  close: 1,      // near match: slip in pronunciation or recogniser noise
  gap: -1,       // extra heard word, or skipped expected word
  subBase: -1.6, // wrong word; score = subBase + similarity
};

export const CLOSE_THRESHOLD = 0.75;
export const EXACT_THRESHOLD = 0.99;

function pairScore(sim, close = CLOSE_THRESHOLD) {
  if (sim >= EXACT_THRESHOLD) return { s: SCORE.exact, type: 'match' };
  if (sim >= close) return { s: SCORE.close, type: 'close' };
  return { s: SCORE.subBase + sim, type: 'sub' };
}

/**
 * @param {string[]} expected   all expected words (mushaf text) for the session
 * @param {number}   startPos   index of the next word the reciter should say
 * @param {string[]} heard      recognised words to place
 * @param {object}   [opt]
 * @param {number}   [opt.lookahead=30] how far past startPos a skip may reach
 * @param {number}   [opt.close] similarity from which a word counts as a near match (amber) rather than a mistake
 * @returns {{ops: Array<{type:string,e:number|null,h:string|null,sim:number}>, endPos:number, score:number}}
 */
export function align(expected, startPos, heard, opt = {}) {
  const lookahead = opt.lookahead ?? 30;
  const close = opt.close ?? CLOSE_THRESHOLD;
  const n = heard.length;
  const m = Math.max(0, Math.min(expected.length - startPos, n + lookahead));
  if (n === 0) return { ops: [], endPos: startPos, score: 0 };

  // dp[i][j]: best score having placed heard[0..i) and consumed expected window [0..j)
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const bt = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); // 1 diag, 2 ins(heard), 3 del(expected)
  const sims = Array.from({ length: n }, () => new Float64Array(m));

  for (let j = 1; j <= m; j++) { dp[0][j] = dp[0][j - 1] + SCORE.gap; bt[0][j] = 3; }
  for (let i = 1; i <= n; i++) { dp[i][0] = dp[i - 1][0] + SCORE.gap; bt[i][0] = 2; }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sim = similarity(expected[startPos + j - 1], heard[i - 1]);
      sims[i - 1][j - 1] = sim;
      const diag = dp[i - 1][j - 1] + pairScore(sim, close).s;
      const ins = dp[i - 1][j] + SCORE.gap;
      const del = dp[i][j - 1] + SCORE.gap;
      // Tie-break: prefer treating a heard word as extra (ins) over accusing a
      // mistake; prefer a match over skipping.
      if (diag > ins && diag >= del) { dp[i][j] = diag; bt[i][j] = 1; }
      else if (ins >= del) { dp[i][j] = ins; bt[i][j] = 2; }
      else { dp[i][j] = del; bt[i][j] = 3; }
    }
  }

  // Free end on the expected side: choose the best column in the last row.
  let bestJ = 0;
  for (let j = 1; j <= m; j++) if (dp[n][j] > dp[n][bestJ]) bestJ = j;

  const ops = [];
  let i = n, j = bestJ;
  while (i > 0 || j > 0) {
    const b = bt[i][j];
    if (b === 1) {
      const sim = sims[i - 1][j - 1];
      ops.push({ type: pairScore(sim, close).type, e: startPos + j - 1, h: heard[i - 1], sim });
      i--; j--;
    } else if (b === 2) {
      ops.push({ type: 'ins', e: null, h: heard[i - 1], sim: 0 });
      i--;
    } else {
      ops.push({ type: 'del', e: startPos + j - 1, h: null, sim: 0 });
      j--;
    }
  }
  ops.reverse();

  // Skips before the first matched word only count once something after them
  // was actually recited; trailing skips cannot exist (free end).
  return { ops, endPos: startPos + bestJ, score: dp[n][bestJ] };
}

/**
 * Find where in the expected text a run of heard words most likely sits.
 * Used when the reciter starts somewhere other than the selected ayah.
 * @returns {{pos:number, matched:number}|null} pos = index after the last matched word
 */
export function locate(expected, heard, minMatched = 3) {
  if (heard.length < minMatched) return null;
  let best = null;
  for (let start = 0; start < expected.length; start++) {
    const first = similarity(expected[start], heard[0]);
    if (first < CLOSE_THRESHOLD) continue;
    const r = align(expected, start, heard, { lookahead: 4 });
    const matched = r.ops.filter((o) => o.type === 'match' || o.type === 'close').length;
    if (matched >= minMatched && (!best || r.score > best.score)) {
      best = { pos: r.endPos, start, matched, score: r.score };
    }
  }
  return best;
}
