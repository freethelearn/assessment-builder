// How many questions of each type, and which ones. Pure functions, no
// browser APIs, so they run under `npm test` too.
import { FORMAT_TO_TYPE, NEW_TYPES } from './types.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The share of each supported type on the CAASPP blueprint for this grade.
export function typeShares(blueprint) {
  const src = blueprint?.formats?.blueprintShare?.adjusted || blueprint?.formats?.taskModelShare || {};
  const out = {};
  for (const [fmt, share] of Object.entries(src)) {
    const t = FORMAT_TO_TYPE[fmt];
    if (!t || t === 'full-write') continue;
    out[t] = (out[t] || 0) + share;
  }
  return out;
}

// Spread n questions across types by share (largest remainder), never asking
// for more of a type than the bank has, and moving any shortfall to the
// types that still have questions.
export function allocate(n, shares, available) {
  const types = Object.keys(available).filter((t) => available[t] > 0);
  if (!types.length || n <= 0) return {};
  let weights = Object.fromEntries(types.map((t) => [t, shares[t] || 0]));
  if (types.every((t) => weights[t] === 0)) weights = Object.fromEntries(types.map((t) => [t, 1]));
  const counts = Object.fromEntries(types.map((t) => [t, 0]));
  let left = Math.min(n, types.reduce((s, t) => s + available[t], 0));
  while (left > 0) {
    const open = types.filter((t) => counts[t] < available[t] && weights[t] > 0);
    const pool = open.length ? open : types.filter((t) => counts[t] < available[t]);
    if (!pool.length) break;
    const total = pool.reduce((s, t) => s + (weights[t] || 1), 0);
    const want = left;
    const raw = pool.map((t) => ({ t, x: (want * (weights[t] || 1)) / total }));
    let given = 0;
    for (const r of raw) {
      const add = Math.min(Math.floor(r.x), available[r.t] - counts[r.t]);
      counts[r.t] += add;
      given += add;
    }
    let rest = want - given;
    const byRemainder = raw
      .map((r) => ({ ...r, rem: r.x - Math.floor(r.x) }))
      .sort((a, b) => b.rem - a.rem || (weights[b.t] || 0) - (weights[a.t] || 0));
    for (const r of byRemainder) {
      if (rest <= 0) break;
      if (counts[r.t] < available[r.t]) { counts[r.t]++; rest--; given++; }
    }
    if (given === 0) break;
    left -= given;
  }
  for (const t of Object.keys(counts)) if (!counts[t]) delete counts[t];
  return counts;
}

const firstStandard = (it) => (it.standards && it.standards[0]) || it.target || '';

// Natural order for codes like 4.NBT.B.10 so 10 sorts after 9.
export function codeCompare(a, b) {
  return String(a).localeCompare(String(b), 'en', { numeric: true });
}

// Choose `count` questions of one type, spreading them across standards.
function spread(candidates, count, rand) {
  const groups = new Map();
  for (const it of shuffle(candidates, rand)) {
    const k = firstStandard(it);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  const keys = shuffle([...groups.keys()], rand);
  const out = [];
  while (out.length < count && keys.some((k) => groups.get(k).length)) {
    for (const k of keys) {
      if (out.length >= count) break;
      const g = groups.get(k);
      if (g.length) out.push(g.shift());
    }
  }
  return out;
}

const CLAIM_ORDER = { 'm-c1': 1, 'm-c2': 2, 'm-c3': 3, 'm-c4': 4, 'e-c1': 1, 'e-c2': 2, 'e-c3': 3, 'e-c4': 4 };

export function orderItems(items, subject, passageOrder = []) {
  const key = (it) => {
    if (it.type === 'full-write') return [99, '', ''];
    if (subject === 'ela') {
      const p = it.passage ? passageOrder.indexOf(it.passage) : -1;
      return [p >= 0 ? p : 5 + (CLAIM_ORDER[it.claim] || 0), it.target || '', firstStandard(it)];
    }
    return [CLAIM_ORDER[it.claim] || 5, firstStandard(it), it.target || ''];
  };
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    return (ka[0] - kb[0]) || codeCompare(ka[1], kb[1]) || codeCompare(ka[2], kb[2]);
  });
}

// Build an assessment: counts by type, then the questions.
export function buildAssessment({ pool, n, shares, seed = Date.now(), subject, passageOrder = [], fullWrite = false }) {
  const rand = rng(seed);
  const writes = fullWrite ? pool.filter((it) => it.type === 'full-write') : [];
  const reserve = writes.length ? 1 : 0;
  const rest = pool.filter((it) => it.type !== 'full-write');
  const available = {};
  for (const it of rest) available[it.type] = (available[it.type] || 0) + 1;
  // Drag and drop and graphing get a small share where the blueprint has none
  // (ELA), so a teacher who picked them still sees them in a build.
  const weights = { ...shares };
  for (const t of NEW_TYPES) if (!weights[t]) weights[t] = 0.03;
  const counts = allocate(n - reserve, weights, available);
  let chosen = [];
  for (const [type, c] of Object.entries(counts)) chosen.push(...spread(rest.filter((it) => it.type === type), c, rand));
  if (reserve) {
    chosen.push(spread(writes, 1, rand)[0]);
    counts['full-write'] = 1;
  }
  chosen = orderItems(chosen, subject, passageOrder);
  return { counts, items: chosen };
}

// Questions that could replace `item`: same type and in scope, not already
// used; the same standard first, then the same target, then the rest.
export function swapCandidates(item, pool, usedIds) {
  const s = firstStandard(item);
  return pool
    .filter((it) => it.type === item.type && !usedIds.has(it.id) && it.id !== item.id)
    .map((it) => ({ it, rank: firstStandard(it) === s ? 0 : it.target === item.target ? 1 : 2 }))
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.it);
}

// How the assessment compares to CAASPP.
export function balance(items, shares) {
  const n = items.length || 1;
  const byType = {};
  const byClaim = {};
  const byDok = { 1: 0, 2: 0, 3: 0 };
  const standards = new Set();
  for (const it of items) {
    byType[it.type] = (byType[it.type] || 0) + 1;
    byClaim[it.claim] = (byClaim[it.claim] || 0) + 1;
    byDok[it.dok] = (byDok[it.dok] || 0) + 1;
    for (const s of it.standards || []) standards.add(s);
  }
  const shareTotal = Object.values(shares).reduce((a, b) => a + b, 0) || 1;
  const typeRows = Object.keys({ ...shares, ...byType })
    .filter((t) => t !== 'full-write')
    .map((t) => ({ type: t, count: byType[t] || 0, target: Math.round(((shares[t] || 0) / shareTotal) * n * 10) / 10 }));
  return { byType, byClaim, byDok, standards: [...standards].sort(codeCompare), typeRows };
}
