// Graphing and drag and drop: the math behind them, with no browser APIs, so
// the scoring runs under `npm test` and `npm run check` too.
//
// A graphing question has a `graph` object:
//   kind        points | line | bars | lineplot | numberline
//   x, y        { min, max, step, label, denominator } for the axes
//   categories  bar labels (bars)
//   x.labels    'whole' on a number line prints only whole-number labels, so the
//               tick a student must find is not already named
//   ticks       the values on a line plot, as text: ["1/4", "1/2", "3/4"]
//   maxPoints   most points a student can place (points, numberline)
//   tolerance   how far off a point or bar may be and still count (default 0)
// and an `answer` in the same shape a student's response takes:
//   points      [[x, y], ...]           every point, in any order
//   line        [[x1, y1], [x2, y2]]    any two different points on the line count
//   numberline  [x, ...]
//   bars        [height, ...]           one per category
//   lineplot    [count, ...]            how many X marks above each tick

export const GRAPH_KINDS = {
  points: 'Plot points',
  line: 'Draw a line through two points',
  bars: 'Bar graph',
  lineplot: 'Line plot (dot plot)',
  numberline: 'Mark a number line',
};

const EPS = 1e-9;
const round = (v) => Math.round(v * 1e9) / 1e9;

// Text like "3/4", "-2", "1 1/2" or "0.75" as a number, or null.
export function parseNumber(s) {
  const raw = String(s ?? '').trim().replace(/[−–]/g, '-');
  if (!raw) return null;
  const mixed = raw.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed && Number(mixed[4]) !== 0) return (mixed[1] ? -1 : 1) * (Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4]));
  const frac = raw.match(/^(-?\d+)\/(\d+)$/);
  if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2]);
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(raw)) return Number(raw);
  return null;
}

// Snap a value to the axis grid and keep it inside the axis.
export function snap(v, axis) {
  const step = axis.step || 1;
  const k = Math.round((v - axis.min) / step);
  return round(Math.min(axis.max, Math.max(axis.min, axis.min + k * step)));
}

export const onGrid = (v, axis) => {
  const k = (v - axis.min) / (axis.step || 1);
  return Math.abs(k - Math.round(k)) < 1e-6 && v >= axis.min - EPS && v <= axis.max + EPS;
};

export function tickValues(axis) {
  const out = [];
  const n = Math.round((axis.max - axis.min) / (axis.step || 1));
  for (let k = 0; k <= n; k++) out.push(round(axis.min + k * (axis.step || 1)));
  return out;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

// How a value is written on an axis: as a fraction over the axis denominator
// when it has one (grade 3 number lines read 0, 1/4, 2/4, 3/4, 1), otherwise
// as a plain number.
export function formatValue(v, axis = {}) {
  const d = axis.denominator;
  if (d) {
    const num = Math.round(v * d);
    if (Math.abs(num / d - v) < 1e-6) {
      if (num % d === 0) return String(num / d);
      if (axis.simplify) {
        const g = gcd(num, d);
        return `${num / g}/${d / g}`;
      }
      return `${num}/${d}`;
    }
  }
  return String(round(v));
}

// Every how many ticks to print a label, so labels never crowd.
export function labelEvery(axis, most = 11) {
  const n = Math.round((axis.max - axis.min) / (axis.step || 1));
  if (n <= most - 1) return 1;
  for (const k of [2, 4, 5, 10, 20, 25, 50, 100]) if (n / k <= most - 1) return k;
  return Math.ceil(n / (most - 1));
}

const tol = (item) => (Number(item.graph?.tolerance) || 0) + 1e-6;

function matchAll(keys, given, close) {
  if (!Array.isArray(given) || given.length !== keys.length) return false;
  const used = new Set();
  return keys.every((k) => {
    const i = given.findIndex((g, j) => !used.has(j) && close(k, g));
    if (i < 0) return false;
    used.add(i);
    return true;
  });
}

export function lineThrough([[x1, y1], [x2, y2]]) {
  return { x1, y1, dx: x2 - x1, dy: y2 - y1 };
}

const distanceToLine = (L, [x, y]) => Math.abs(L.dx * (y - L.y1) - L.dy * (x - L.x1)) / Math.hypot(L.dx, L.dy);

export function scoreGraph(item, response) {
  const g = item.graph || {};
  const t = tol(item);
  const key = item.answer;
  const r = response;
  switch (g.kind) {
    case 'points':
      return matchAll(key, r, (a, b) => Array.isArray(b) && Math.abs(a[0] - b[0]) <= t && Math.abs(a[1] - b[1]) <= t);
    case 'numberline':
      return matchAll(key, r, (a, b) => typeof b === 'number' && Math.abs(a - b) <= t);
    case 'line': {
      if (!Array.isArray(r) || r.length !== 2 || !r.every((p) => Array.isArray(p))) return false;
      if (Math.abs(r[0][0] - r[1][0]) < EPS && Math.abs(r[0][1] - r[1][1]) < EPS) return false;
      const L = lineThrough(key);
      return r.every((p) => distanceToLine(L, p) <= t);
    }
    case 'bars':
      return Array.isArray(r) && r.length === key.length && key.every((v, i) => typeof r[i] === 'number' && Math.abs(r[i] - v) <= t);
    case 'lineplot':
      return Array.isArray(r) && r.length === key.length && key.every((v, i) => (r[i] || 0) === v);
    default:
      return false;
  }
}

export function graphAnswered(item, r) {
  const g = item.graph || {};
  if (!Array.isArray(r)) return false;
  if (g.kind === 'line') return r.length === 2;
  if (g.kind === 'bars') return r.length === (g.categories || []).length && r.every((v) => typeof v === 'number');
  if (g.kind === 'lineplot') return r.some((v) => v > 0);
  return r.length > 0;
}

// The empty response a student starts from.
export function emptyGraph(item) {
  const g = item.graph || {};
  if (g.kind === 'bars') return (g.categories || []).map(() => null);
  if (g.kind === 'lineplot') return (g.ticks || []).map(() => 0);
  return [];
}


// ---- where things are drawn -------------------------------------------------
// Positions in SVG units. The component draws with these, and the browser
// tests use them to know where to click.

export function planeLayout(g) {
  const nx = Math.round((g.x.max - g.x.min) / g.x.step);
  const ny = Math.round((g.y.max - g.y.min) / g.y.step);
  // Square cells for coordinate geometry; for a graph of two quantities with
  // different scales, each axis gets its own spacing so the grid is not a sliver.
  const square = g.square ?? (g.x.step === g.y.step && Math.abs(nx - ny) <= 4);
  const fit = (n) => Math.max(14, Math.min(40, 320 / n));
  const cx = square ? Math.min(fit(nx), fit(ny)) : fit(nx);
  const cy = square ? cx : fit(ny);
  const ml = 40, mr = 14, mt = g.y.label ? 26 : 12, mb = g.x.label ? 44 : 28;
  const pw = nx * cx, ph = ny * cy;
  const X = (v) => ml + ((v - g.x.min) / (g.x.max - g.x.min)) * pw;
  const Y = (v) => mt + ((g.y.max - v) / (g.y.max - g.y.min)) * ph;
  const fromPx = (px, py) => [g.x.min + ((px - ml) / pw) * (g.x.max - g.x.min), g.y.max - ((py - mt) / ph) * (g.y.max - g.y.min)];
  return { W: ml + pw + mr, H: mt + ph + mb, ml, mt, pw, ph, X, Y, fromPx };
}

export function lineLayout(g) {
  const n = Math.round((g.x.max - g.x.min) / g.x.step);
  const pw = Math.min(560, Math.max(360, n * 44));
  const ml = 24, mr = 24;
  const X = (v) => ml + ((v - g.x.min) / (g.x.max - g.x.min)) * pw;
  const fromPx = (px) => g.x.min + ((px - ml) / pw) * (g.x.max - g.x.min);
  return { W: ml + pw + mr, H: g.x.label ? 96 : 76, X, fromPx, y0: 34 };
}

export function barLayout(g) {
  const k = g.categories.length;
  const colW = Math.max(52, Math.min(90, 320 / k));
  const ml = 44, mr = 12, mt = g.y.label ? 26 : 12, ph = 220, mb = g.x?.label ? 58 : 40;
  const pw = colW * k;
  const Y = (v) => mt + ((g.y.max - v) / (g.y.max - g.y.min)) * ph;
  return { W: ml + pw + mr, H: mt + ph + mb, ml, mt, pw, ph, colW, Y, fromY: (py) => g.y.max - ((py - mt) / ph) * (g.y.max - g.y.min) };
}

export function plotLayout(g, answer) {
  const k = g.ticks.length;
  const colW = Math.max(40, Math.min(64, 360 / k));
  const levels = g.maxCount || Math.max(5, Math.max(...(answer || [0])) + 2);
  const ml = 24, mr = 24, mt = 10, xh = 18;
  const pw = colW * k;
  const y0 = mt + levels * xh + 8;
  return { W: ml + pw + mr, H: y0 + (g.x?.label ? 52 : 34), ml, pw, colW, levels, xh, y0 };
}

// ---- drag and drop --------------------------------------------------------
// mode "sort":  tiles go into bins. answer maps every tile id to a bin id.
// mode "order": tiles fill numbered slots (or a row, for building an equation).
//               answer is the list of tile ids in order; extra tiles are
//               distractors. Tiles with the same text are interchangeable, and
//               `alsoAccept` lists other correct orders.

export const slotCount = (item) => item.slots || (Array.isArray(item.answer) ? item.answer.length : 0);

export function scoreDrag(item, r) {
  if (!r) return false;
  if (item.mode === 'sort') return (item.tiles || []).every((t) => r[t.id] != null && r[t.id] === item.answer[t.id]);
  if (!Array.isArray(r) || r.length !== slotCount(item) || r.some((x) => !x)) return false;
  const text = (id) => String(item.tiles.find((t) => t.id === id)?.text ?? id).replace(/\s+/g, ' ').trim();
  const given = r.map(text).join('\u0001');
  return [item.answer, ...(item.alsoAccept || [])].some((seq) => seq.map(text).join('\u0001') === given);
}

export function dragAnswered(item, r) {
  if (!r) return false;
  if (item.mode === 'sort') return (item.tiles || []).every((t) => r[t.id]);
  return Array.isArray(r) && r.length === slotCount(item) && r.every(Boolean);
}
