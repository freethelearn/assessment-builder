// Scoring for the practice view. Questions a computer cannot score (short
// answers and full writing) are left for the teacher.
import { scoreGraph, graphAnswered, scoreDrag, dragAnswered } from './graph.js';

const same = (a, b) => {
  const x = [...(Array.isArray(a) ? a : [])].sort();
  const y = [...(Array.isArray(b) ? b : [])].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

function numberValue(s) {
  const raw = String(s).trim().replace(/^\$/, '');
  const mixed = raw.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed && Number(mixed[3]) !== 0) {
    const whole = Number(mixed[1]);
    return (whole < 0 || raw.startsWith('-') ? -1 : 1) * (Math.abs(whole) + Number(mixed[2]) / Number(mixed[3]));
  }
  const t = raw.replace(/\s+/g, '').replace(/,(?=\d{3}\b)/g, '');
  if (/^-?\d+(\.\d+)?$/.test(t) || /^-?\d*\.\d+$/.test(t)) return Number(t);
  const m = t.match(/^(-?\d+)\/(\d+)$/);
  if (m && Number(m[2]) !== 0) return Number(m[1]) / Number(m[2]);
  return null;
}

const squash = (s) => String(s || '').toLowerCase().replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/\\times/g, '*').replace(/[$]/g, '');

export function numericMatches(given, accepted) {
  if (given == null || String(given).trim() === '') return false;
  const g = squash(given);
  const gv = numberValue(given);
  return (accepted || []).some((a) => {
    if (squash(a) === g) return true;
    const av = numberValue(a);
    return gv != null && av != null && Math.abs(gv - av) < 1e-9;
  });
}

// Returns { auto: bool, correct: bool|null, points, max }.
export function scoreItem(item, response) {
  switch (item.type) {
    case 'multiple-choice':
      return { auto: true, correct: response === item.answer, points: response === item.answer ? 1 : 0, max: 1 };
    case 'multi-select':
    case 'hot-text': {
      const ok = same(response, item.answer);
      return { auto: true, correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    case 'numeric': {
      const ok = numericMatches(response, item.answer);
      return { auto: true, correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    case 'matching-table': {
      const ok = (item.rows || []).every((r) => (response || {})[r.id] === item.answer[r.id]);
      return { auto: true, correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    case 'ebsr': {
      const r = response || [];
      const partOk = (p, v) => (Array.isArray(p.answer) ? same(v, p.answer) : v === p.answer);
      const a = partOk(item.parts[0], r[0]);
      const b = partOk(item.parts[1], r[1]);
      // As on CAASPP: full credit for both parts, partial for Part A alone.
      const points = a && b ? 2 : a ? 1 : 0;
      return { auto: true, correct: a && b, points, max: 2 };
    }
    case 'drag-drop': {
      const ok = scoreDrag(item, response);
      return { auto: true, correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    case 'graphing': {
      const ok = scoreGraph(item, response);
      return { auto: true, correct: ok, points: ok ? 1 : 0, max: 1 };
    }
    default:
      return { auto: false, correct: null, points: 0, max: item.type === 'full-write' ? 4 : 2 };
  }
}

export function isAnswered(item, response) {
  if (response == null) return false;
  switch (item.type) {
    case 'multi-select': case 'hot-text': return Array.isArray(response) && response.length > 0;
    case 'matching-table': return (item.rows || []).every((r) => response[r.id]);
    case 'drag-drop': return dragAnswered(item, response);
    case 'graphing': return graphAnswered(item, response);
    case 'ebsr': return Array.isArray(response) && response[0] != null && response[1] != null && (!Array.isArray(response[1]) || response[1].length > 0);
    default: return String(response).trim() !== '';
  }
}
