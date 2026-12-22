// Graphing: a coordinate grid, a number line, a bar graph or a line plot.
// Students click or tap to place, and every graph also has typed controls
// below it, so the whole question works from the keyboard alone.
import { useId, useRef, useState } from 'react';
import { GRAPH_KINDS, emptyGraph, formatValue, labelEvery, onGrid, parseNumber, snap, tickValues, planeLayout, lineLayout, barLayout, plotLayout } from '../lib/graph.js';

const INK = '#0F1419';
const field = 'w-24 rounded-lg border-2 border-ink/20 bg-white px-2 py-1.5 focus:border-ink focus:outline-none';
const pt = (p, g) => `(${formatValue(p[0], g.x)}, ${formatValue(p[1], g.y)})`;
const LETTERS = 'ABCDEFGHIJKL';

function svgPoint(svg, e) {
  const p = svg.createSVGPoint();
  p.x = e.clientX;
  p.y = e.clientY;
  const m = svg.getScreenCTM();
  return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}

// ---- the drawing -------------------------------------------------------------

function Plane({ g, value, hover, kind }) {
  const L = planeLayout(g);
  const xs = tickValues(g.x), ys = tickValues(g.y);
  const ex = labelEvery(g.x), ey = labelEvery(g.y);
  const ax = g.x.min <= 0 && g.x.max >= 0 ? 0 : g.x.min;
  const ay = g.y.min <= 0 && g.y.max >= 0 ? 0 : g.y.min;
  const pts = value || [];
  let seg = null;
  if (kind === 'line' && pts.length === 2) {
    const [[x1, y1], [x2, y2]] = pts;
    const dx = x2 - x1, dy = y2 - y1;
    if (dx || dy) {
      // Extend the line to the edges of the grid.
      const ts = [];
      const add = (t) => { const x = x1 + t * dx, y = y1 + t * dy; if (x >= g.x.min - 1e-9 && x <= g.x.max + 1e-9 && y >= g.y.min - 1e-9 && y <= g.y.max + 1e-9) ts.push(t); };
      if (dx) { add((g.x.min - x1) / dx); add((g.x.max - x1) / dx); }
      if (dy) { add((g.y.min - y1) / dy); add((g.y.max - y1) / dy); }
      if (ts.length >= 2) {
        const a = Math.min(...ts), b = Math.max(...ts);
        seg = [L.X(x1 + a * dx), L.Y(y1 + a * dy), L.X(x1 + b * dx), L.Y(y1 + b * dy)];
      }
    }
  }
  return (
    <>
      <rect x={L.ml} y={L.mt} width={L.pw} height={L.ph} fill="white" />
      {xs.map((v) => <line key={`gx${v}`} x1={L.X(v)} x2={L.X(v)} y1={L.mt} y2={L.mt + L.ph} stroke={INK} strokeOpacity={0.15} />)}
      {ys.map((v) => <line key={`gy${v}`} y1={L.Y(v)} y2={L.Y(v)} x1={L.ml} x2={L.ml + L.pw} stroke={INK} strokeOpacity={0.15} />)}
      <line x1={L.X(ax)} x2={L.X(ax)} y1={L.mt} y2={L.mt + L.ph} stroke={INK} strokeWidth={2} />
      <line y1={L.Y(ay)} y2={L.Y(ay)} x1={L.ml} x2={L.ml + L.pw} stroke={INK} strokeWidth={2} />
      {xs.map((v, i) => (i % ex === 0 ? <text key={`lx${v}`} x={L.X(v)} y={L.mt + L.ph + 16} fontSize={11} textAnchor="middle" fill={INK}>{formatValue(v, g.x)}</text> : null))}
      {ys.map((v, i) => (i % ey === 0 ? <text key={`ly${v}`} x={L.ml - 6} y={L.Y(v) + 4} fontSize={11} textAnchor="end" fill={INK}>{formatValue(v, g.y)}</text> : null))}
      {g.x.label && <text x={L.ml + L.pw / 2} y={L.H - 8} fontSize={12} fontWeight={600} textAnchor="middle" fill={INK}>{g.x.label}</text>}
      {g.y.label && <text x={L.ml - 30} y={14} fontSize={12} fontWeight={600} fill={INK}>{g.y.label}</text>}
      {seg && <line x1={seg[0]} y1={seg[1]} x2={seg[2]} y2={seg[3]} stroke={INK} strokeWidth={2.5} />}
      {hover && <circle cx={L.X(hover[0])} cy={L.Y(hover[1])} r={8} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={2} />}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={L.X(p[0])} cy={L.Y(p[1])} r={6} fill={INK} />
          {pts.length > 1 && kind === 'points' && <text x={L.X(p[0]) + 8} y={L.Y(p[1]) - 7} fontSize={11} fontWeight={700} fill={INK}>{LETTERS[i]}</text>}
        </g>
      ))}
    </>
  );
}

function NumberLine({ g, value, hover }) {
  const L = lineLayout(g);
  const xs = tickValues(g.x);
  const e = labelEvery(g.x);
  return (
    <>
      <line x1={L.X(g.x.min) - 12} x2={L.X(g.x.max) + 12} y1={L.y0} y2={L.y0} stroke={INK} strokeWidth={2} />
      <path d={`M ${L.X(g.x.min) - 16} ${L.y0} l 8 -5 v 10 z M ${L.X(g.x.max) + 16} ${L.y0} l -8 -5 v 10 z`} fill={INK} />
      {xs.map((v, i) => (
        <g key={v}>
          <line x1={L.X(v)} x2={L.X(v)} y1={L.y0 - (i % e === 0 ? 8 : 5)} y2={L.y0 + (i % e === 0 ? 8 : 5)} stroke={INK} strokeWidth={1.5} />
          {(g.x.labels === 'whole' ? Math.abs(v - Math.round(v)) < 1e-9 : i % e === 0) && <text x={L.X(v)} y={L.y0 + 24} fontSize={12} textAnchor="middle" fill={INK}>{formatValue(v, g.x)}</text>}
        </g>
      ))}
      {g.x.label && <text x={L.W / 2} y={L.H - 6} fontSize={12} fontWeight={600} textAnchor="middle" fill={INK}>{g.x.label}</text>}
      {hover != null && <circle cx={L.X(hover)} cy={L.y0} r={9} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={2} />}
      {(value || []).map((v, i) => <circle key={i} cx={L.X(v)} cy={L.y0} r={7} fill={INK} />)}
    </>
  );
}

function words(label, max = 11) {
  const out = [''];
  for (const w of String(label).split(/\s+/)) {
    if (out[out.length - 1] && (out[out.length - 1] + ' ' + w).length > max) out.push(w);
    else out[out.length - 1] = out[out.length - 1] ? `${out[out.length - 1]} ${w}` : w;
  }
  return out.slice(0, 2);
}

function Bars({ g, value }) {
  const L = barLayout(g);
  const ys = tickValues(g.y);
  const e = labelEvery(g.y);
  return (
    <>
      <rect x={L.ml} y={L.mt} width={L.pw} height={L.ph} fill="white" />
      {ys.map((v, i) => (
        <g key={v}>
          <line x1={L.ml} x2={L.ml + L.pw} y1={L.Y(v)} y2={L.Y(v)} stroke={INK} strokeOpacity={i % e === 0 ? 0.2 : 0.08} />
          {i % e === 0 && <text x={L.ml - 6} y={L.Y(v) + 4} fontSize={11} textAnchor="end" fill={INK}>{formatValue(v, g.y)}</text>}
        </g>
      ))}
      {g.categories.map((c, i) => {
        const v = value?.[i];
        const x = L.ml + i * L.colW;
        return (
          <g key={c}>
            {typeof v === 'number' && v !== g.y.min && <rect x={x + L.colW * 0.2} width={L.colW * 0.6} y={Math.min(L.Y(v), L.Y(Math.max(g.y.min, 0)))} height={Math.abs(L.Y(v) - L.Y(Math.max(g.y.min, 0)))} fill="rgb(var(--brand-rgb))" stroke={INK} strokeWidth={2} />}
            {words(c).map((w, j) => <text key={j} x={x + L.colW / 2} y={L.mt + L.ph + 16 + j * 13} fontSize={11} textAnchor="middle" fill={INK}>{w}</text>)}
          </g>
        );
      })}
      <line x1={L.ml} x2={L.ml} y1={L.mt} y2={L.mt + L.ph} stroke={INK} strokeWidth={2} />
      <line x1={L.ml} x2={L.ml + L.pw} y1={L.mt + L.ph} y2={L.mt + L.ph} stroke={INK} strokeWidth={2} />
      {g.x?.label && <text x={L.ml + L.pw / 2} y={L.H - 6} fontSize={12} fontWeight={600} textAnchor="middle" fill={INK}>{g.x.label}</text>}
      {g.y.label && <text x={4} y={14} fontSize={12} fontWeight={600} fill={INK}>{g.y.label}</text>}
    </>
  );
}

function LinePlot({ g, value, answer }) {
  const L = plotLayout(g, answer);
  return (
    <>
      <line x1={L.ml - 12} x2={L.ml + L.pw + 12} y1={L.y0} y2={L.y0} stroke={INK} strokeWidth={2} />
      {g.ticks.map((t, i) => {
        const cx = L.ml + (i + 0.5) * L.colW;
        return (
          <g key={t}>
            <line x1={cx} x2={cx} y1={L.y0 - 6} y2={L.y0 + 6} stroke={INK} strokeWidth={1.5} />
            <text x={cx} y={L.y0 + 22} fontSize={12} textAnchor="middle" fill={INK}>{t}</text>
            {Array.from({ length: value?.[i] || 0 }, (_, j) => (
              <text key={j} x={cx} y={L.y0 - 10 - j * L.xh} fontSize={17} fontWeight={700} textAnchor="middle" fill={INK}>×</text>
            ))}
          </g>
        );
      })}
      {g.x?.label && <text x={L.W / 2} y={L.H - 6} fontSize={12} fontWeight={600} textAnchor="middle" fill={INK}>{g.x.label}</text>}
    </>
  );
}

function Drawing({ item, value, hover, svgRef, onPointer, onLeave, label, interactive }) {
  const g = item.graph;
  let size;
  let body;
  if (g.kind === 'points' || g.kind === 'line') {
    size = planeLayout(g);
    body = <Plane g={g} value={value} hover={hover} kind={g.kind} />;
  } else if (g.kind === 'numberline') {
    size = lineLayout(g);
    body = <NumberLine g={g} value={value} hover={hover} />;
  } else if (g.kind === 'bars') {
    size = barLayout(g);
    body = <Bars g={g} value={value} />;
  } else {
    size = plotLayout(g, item.answer);
    body = <LinePlot g={g} value={value} answer={item.answer} />;
  }
  const { W, H } = size;
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      style={{ maxWidth: '100%', height: 'auto', touchAction: interactive ? 'manipulation' : undefined }}
      className={`graph-svg graph-${g.kind} block ${interactive ? 'cursor-crosshair' : ''}`}
      role="img"
      aria-label={label}
      onClick={onPointer && ((e) => onPointer(e, 'click'))}
      onPointerMove={onPointer && ((e) => e.pointerType === 'mouse' && onPointer(e, 'hover'))}
      onPointerLeave={onLeave}
      fontFamily="Inter Variable, system-ui, sans-serif"
    >
      {body}
    </svg>
  );
}

// ---- describing a graph in words -------------------------------------------

export function describe(item, value) {
  const g = item.graph;
  const v = value ?? emptyGraph(item);
  switch (g.kind) {
    case 'points': return v.length ? `Points: ${v.map((p) => pt(p, g)).join(', ')}` : 'No points placed';
    case 'line': return v.length === 2 ? `Line through ${pt(v[0], g)} and ${pt(v[1], g)}` : v.length ? `One point placed: ${pt(v[0], g)}. A line needs two.` : 'No points placed';
    case 'numberline': return v.length ? `Points at ${v.map((x) => formatValue(x, g.x)).join(', ')}` : 'No points placed';
    case 'bars': return g.categories.map((c, i) => `${c}: ${typeof v[i] === 'number' ? formatValue(v[i], g.y) : 'not set'}`).join('; ');
    case 'lineplot': return g.ticks.map((t, i) => `${t}: ${v[i] || 0}`).join('; ');
    default: return '';
  }
}

function axisWords(g) {
  if (g.kind === 'points' || g.kind === 'line') return `Coordinate grid, x from ${formatValue(g.x.min, g.x)} to ${formatValue(g.x.max, g.x)}, y from ${formatValue(g.y.min, g.y)} to ${formatValue(g.y.max, g.y)}, in steps of ${formatValue(g.x.step, g.x)}.`;
  if (g.kind === 'numberline') return `Number line from ${formatValue(g.x.min, g.x)} to ${formatValue(g.x.max, g.x)}, marked every ${formatValue(g.x.step, { ...g.x, simplify: true })}.`;
  if (g.kind === 'bars') return `Bar graph with bars for ${g.categories.join(', ')}. The scale goes from ${g.y.min} to ${g.y.max} by ${g.y.step}.`;
  return `Line plot with marks at ${g.ticks.join(', ')}.`;
}

// ---- the student's controls ------------------------------------------------

function TakeGraph({ item, value, onChange }) {
  const g = item.graph;
  const v = value ?? emptyGraph(item);
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);
  const [msg, setMsg] = useState('');
  const [x, setX] = useState('');
  const [y, setY] = useState('');
  const uid = useId();
  const max = g.kind === 'line' ? 2 : g.maxPoints || (g.kind === 'numberline' ? 6 : 10);
  const say = (m) => setMsg(m);

  const addPoint = (p) => {
    const same = (q) => (g.kind === 'numberline' ? Math.abs(q - p) < 1e-9 : Math.abs(q[0] - p[0]) < 1e-9 && Math.abs(q[1] - p[1]) < 1e-9);
    const i = v.findIndex(same);
    const name = g.kind === 'numberline' ? formatValue(p, g.x) : pt(p, g);
    if (i >= 0) { onChange(v.filter((_, j) => j !== i)); say(`Removed the point at ${name}.`); return; }
    if (v.length >= max) { say(g.kind === 'line' ? 'A line needs exactly two points. Remove one to place another.' : `You can place up to ${max} points. Remove one first.`); return; }
    onChange([...v, p]);
    say(`Placed a point at ${name}.${g.kind === 'line' && v.length === 1 ? ' The line is drawn through your two points.' : ''}`);
  };

  const onPointer = (e, what) => {
    const svg = svgRef.current;
    if (!svg) return;
    const s = svgPoint(svg, e);
    if (g.kind === 'points' || g.kind === 'line') {
      const L = planeLayout(g);
      if (s.x < L.ml - 8 || s.x > L.ml + L.pw + 8 || s.y < L.mt - 8 || s.y > L.mt + L.ph + 8) { setHover(null); return; }
      const [gx, gy] = L.fromPx(s.x, s.y);
      const p = [snap(gx, g.x), snap(gy, g.y)];
      if (what === 'hover') setHover(p); else addPoint(p);
    } else if (g.kind === 'numberline') {
      const L = lineLayout(g);
      const p = snap(L.fromPx(s.x), g.x);
      if (what === 'hover') setHover(p); else addPoint(p);
    } else if (what === 'click' && g.kind === 'bars') {
      const L = barLayout(g);
      const i = Math.floor((s.x - L.ml) / L.colW);
      if (i < 0 || i >= g.categories.length || s.y > L.mt + L.ph + 4) return;
      const h = snap(L.fromY(s.y), g.y);
      const next = [...v];
      next[i] = h;
      onChange(next);
      say(`The ${g.categories[i]} bar is now ${formatValue(h, g.y)}.`);
    } else if (what === 'click' && g.kind === 'lineplot') {
      const L = plotLayout(g, item.answer);
      const i = Math.floor((s.x - L.ml) / L.colW);
      if (i < 0 || i >= g.ticks.length) return;
      const level = Math.floor((L.y0 - s.y) / L.xh) + 1;
      const next = [...v];
      const c = next[i] || 0;
      if (level >= 1 && level <= c) { next[i] = c - 1; say(`Removed an X above ${g.ticks[i]}. ${next[i]} now.`); }
      else if (c < L.levels) { next[i] = c + 1; say(`Added an X above ${g.ticks[i]}. ${next[i]} now.`); }
      onChange(next);
    }
  };

  const typed = (e) => {
    e.preventDefault();
    const nx = parseNumber(x);
    if (g.kind === 'numberline') {
      if (nx == null) return say('Type a number, like 3 or 3/4.');
      if (!onGrid(nx, g.x)) return say(`${x} is not one of the marks on this number line.`);
      addPoint(Math.round(nx * 1e9) / 1e9);
      setX('');
      return;
    }
    const ny = parseNumber(y);
    if (nx == null || ny == null) return say('Type a number for x and a number for y.');
    if (!onGrid(nx, g.x) || !onGrid(ny, g.y)) return say(`(${x}, ${y}) is not a point on this grid.`);
    addPoint([Math.round(nx * 1e9) / 1e9, Math.round(ny * 1e9) / 1e9]);
    setX('');
    setY('');
  };

  const label = `${axisWords(g)} ${describe(item, v)}.`;
  const help = {
    points: 'Click or tap the grid to place a point. Click a point again to remove it.',
    line: 'Place two points. The line is drawn through them.',
    numberline: 'Click or tap the number line to mark a point. Click it again to remove it.',
    bars: 'Click or tap above a label to set the height of its bar, or type the heights below.',
    lineplot: 'Click or tap above a number to add an X. Click an X to remove it, or use the buttons below.',
  }[g.kind];

  return (
    <div className="mt-3">
      <p className="text-sm text-ink/70">{help}</p>
      <div className="mt-2 overflow-x-auto rounded-xl border-2 border-ink/15 bg-paper/60 p-2">
        <Drawing item={item} value={v} hover={hover} svgRef={svgRef} onPointer={onPointer} onLeave={() => setHover(null)} label={label} interactive />
      </div>

      <div className="mt-3 rounded-xl bg-ink/5 p-3 text-sm">
        <div className="font-semibold">Or use the keyboard</div>
        {(g.kind === 'points' || g.kind === 'line' || g.kind === 'numberline') && (
          <>
            <form onSubmit={typed} className="mt-2 flex flex-wrap items-end gap-2">
              <label className="block">
                <span className="block text-xs font-semibold text-ink/60">{g.kind === 'numberline' ? 'Number' : 'x'}</span>
                <input className={field} value={x} onChange={(e) => setX(e.target.value)} aria-label={g.kind === 'numberline' ? 'Number to mark' : 'x coordinate'} inputMode="text" autoComplete="off" />
              </label>
              {g.kind !== 'numberline' && (
                <label className="block">
                  <span className="block text-xs font-semibold text-ink/60">y</span>
                  <input className={field} value={y} onChange={(e) => setY(e.target.value)} aria-label="y coordinate" inputMode="text" autoComplete="off" />
                </label>
              )}
              <button type="submit" className="btn-quiet btn-small">Add point</button>
            </form>
            {v.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Points placed">
                {v.map((p, i) => {
                  const name = g.kind === 'numberline' ? formatValue(p, g.x) : pt(p, g);
                  return (
                    <li key={i} className="flex items-center gap-1 rounded-lg bg-white px-2 py-1">
                      {g.kind === 'points' && v.length > 1 && <span className="font-bold">{LETTERS[i]}</span>}
                      <span>{name}</span>
                      <button type="button" className="ml-1 rounded px-1 text-ink/60 hover:bg-red-50 hover:text-red-700" onClick={() => { onChange(v.filter((_, j) => j !== i)); say(`Removed the point at ${name}.`); }} aria-label={`Remove the point at ${name}`}>✕</button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
        {g.kind === 'bars' && (
          <div className="mt-2 flex flex-wrap gap-3">
            {g.categories.map((c, i) => (
              <label key={c} className="block">
                <span className="block text-xs font-semibold text-ink/60">{c}</span>
                <input
                  type="number"
                  className={field}
                  min={g.y.min}
                  max={g.y.max}
                  step={g.y.step}
                  value={typeof v[i] === 'number' ? v[i] : ''}
                  aria-label={`Height of the ${c} bar`}
                  onChange={(e) => { const next = [...v]; next[i] = e.target.value === '' ? null : Math.max(g.y.min, Math.min(g.y.max, Number(e.target.value))); onChange(next); }}
                />
              </label>
            ))}
          </div>
        )}
        {g.kind === 'lineplot' && (
          <div className="mt-2 flex flex-wrap gap-2">
            {g.ticks.map((t, i) => (
              <div key={t} className="flex items-center gap-1 rounded-lg bg-white px-2 py-1">
                <span className="min-w-[2.5rem] font-semibold">{t}</span>
                <button type="button" className="h-8 w-8 rounded-lg border-2 border-ink/20 font-bold disabled:opacity-30" disabled={!v[i]} onClick={() => { const next = [...v]; next[i] = (next[i] || 0) - 1; onChange(next); say(`${t}: ${next[i]}.`); }} aria-label={`Remove an X above ${t}`}>−</button>
                <span className="w-5 text-center" aria-label={`${v[i] || 0} above ${t}`}>{v[i] || 0}</span>
                <button type="button" className="h-8 w-8 rounded-lg border-2 border-ink/20 font-bold" onClick={() => { const next = [...v]; next[i] = (next[i] || 0) + 1; onChange(next); say(`${t}: ${next[i]}.`); }} aria-label={`Add an X above ${t}`}>+</button>
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 flex items-center gap-3">
          <button type="button" className="text-sm font-semibold underline disabled:opacity-40" onClick={() => { onChange(emptyGraph(item)); say('Cleared the graph.'); }}>Clear the graph</button>
        </div>
        <p id={`${uid}-msg`} className="mt-1 min-h-[1.25rem] text-ink/70" aria-live="polite">{msg}</p>
      </div>
    </div>
  );
}

export function answerWords(item) {
  const g = item.graph;
  const a = item.answer;
  const near = g.tolerance ? ` Counts as correct within ${g.tolerance} of each value.` : '';
  switch (g.kind) {
    case 'points': return `${a.length === 1 ? 'Point' : 'Points'} ${a.map((p) => pt(p, g)).join(', ')}.${near}`;
    case 'line': return `The line through ${pt(a[0], g)} and ${pt(a[1], g)}. Any two different points on this line are correct.${near}`;
    case 'numberline': return `${a.map((x) => formatValue(x, g.x)).join(', ')}.${near}`;
    case 'bars': return `${g.categories.map((c, i) => `${c} ${formatValue(a[i], g.y)}`).join(', ')}.${near}`;
    case 'lineplot': return `${g.ticks.map((t, i) => `${t}: ${a[i]}`).join(', ')}.`;
    default: return '';
  }
}

export default function Graph({ item, mode, value, onChange }) {
  if (mode === 'take') return <TakeGraph item={item} value={value} onChange={onChange} />;
  const shown = mode === 'key' ? item.answer : emptyGraph(item);
  return (
    <div className="mt-3">
      <div className="inline-block max-w-full rounded border border-ink/20 bg-white p-1">
        <Drawing item={item} value={shown} label={`${axisWords(item.graph)} ${mode === 'key' ? describe(item, item.answer) : ''}`} />
      </div>
      {mode === 'key' && <p className="mt-2"><span className="font-semibold">Answer: </span>{answerWords(item)}</p>}
    </div>
  );
}

export { GRAPH_KINDS };
