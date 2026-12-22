// Edit any question, or write one from a blank template.
import { useEffect, useRef, useState } from 'react';
import Question from '../components/Question.jsx';
import Graph from '../components/Graph.jsx';
import { TYPES } from '../lib/types.js';
import { GRAPH_KINDS, emptyGraph } from '../lib/graph.js';

const field = 'w-full rounded-lg border-2 border-ink/15 bg-white px-3 py-2 focus:border-ink focus:outline-none';
const LETTER = (i) => 'ABCDEF'[i];

function ChoiceEditor({ choices, answer, multi, onChange }) {
  const correct = new Set(Array.isArray(answer) ? answer : [answer]);
  const setChoice = (i, text) => onChange({ choices: choices.map((c, j) => (j === i ? { ...c, text } : c)), answer });
  const mark = (id) => {
    if (!multi) return onChange({ choices, answer: id });
    const next = new Set(correct);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange({ choices, answer: [...next] });
  };
  const add = () => {
    const id = 'abcdefgh'.split('').find((l) => !choices.some((c) => c.id === l));
    onChange({ choices: [...choices, { id, text: '' }], answer });
  };
  const remove = (i) => {
    const id = choices[i].id;
    const rest = choices.filter((_, j) => j !== i);
    const ans = multi ? [...correct].filter((a) => a !== id) : answer === id ? rest[0]?.id : answer;
    onChange({ choices: rest, answer: ans });
  };
  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold">Choices <span className="font-normal text-ink/60">({multi ? 'check every correct answer' : 'mark the correct answer'})</span></div>
      {choices.map((c, i) => (
        <div key={c.id} className="flex items-center gap-2">
          <input type={multi ? 'checkbox' : 'radio'} name="correct" className="h-5 w-5 accent-ink" checked={correct.has(c.id)} onChange={() => mark(c.id)} aria-label={`Choice ${LETTER(i)} is correct`} />
          <span className="w-5 font-semibold">{LETTER(i)}</span>
          <input className={field} value={c.text} onChange={(e) => setChoice(i, e.target.value)} />
          <button type="button" className="px-2 text-ink/50 hover:text-red-700 disabled:opacity-20" disabled={choices.length <= 3} onClick={() => remove(i)} aria-label={`Remove choice ${LETTER(i)}`}>✕</button>
        </div>
      ))}
      {choices.length < 6 && <button type="button" className="text-sm font-semibold underline" onClick={add}>+ Add a choice</button>}
    </div>
  );
}

const newId = (prefix, list) => {
  for (let k = list.length + 1; ; k++) if (!list.some((x) => x.id === `${prefix}${k}`)) return `${prefix}${k}`;
};

function DragEditor({ item, up }) {
  const sort = item.mode === 'sort';
  const order = Array.isArray(item.answer) ? item.answer : [];
  const setMode = (mode) => {
    if (mode === item.mode) return;
    if (mode === 'sort') {
      const bins = item.bins?.length ? item.bins : [{ id: 'b1', label: 'Group 1' }, { id: 'b2', label: 'Group 2' }];
      up({ mode, bins, answer: Object.fromEntries(item.tiles.map((t, i) => [t.id, bins[i % bins.length].id])), slots: undefined, alsoAccept: undefined });
    } else {
      up({ mode, answer: item.tiles.map((t) => t.id), layout: item.layout || 'list' });
    }
  };
  const setPosition = (id, pos) => {
    const next = order.filter((x) => x !== id);
    if (pos) next.splice(Math.min(pos - 1, next.length), 0, id);
    up({ answer: next, slots: undefined });
  };
  const removeTile = (i) => {
    const id = item.tiles[i].id;
    const tiles = item.tiles.filter((_, j) => j !== i);
    if (sort) { const a = { ...item.answer }; delete a[id]; up({ tiles, answer: a }); } else up({ tiles, answer: order.filter((x) => x !== id) });
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <label className="block">
          <span className="text-sm font-semibold">Students</span>
          <select className={`${field} mt-1`} value={item.mode} onChange={(e) => setMode(e.target.value)}>
            <option value="sort">sort tiles into groups</option>
            <option value="order">put tiles in order</option>
          </select>
        </label>
        {!sort && (
          <label className="block">
            <span className="text-sm font-semibold">Shown as</span>
            <select className={`${field} mt-1`} value={item.layout || 'list'} onChange={(e) => up({ layout: e.target.value })}>
              <option value="list">numbered steps</option>
              <option value="row">a row of boxes (build an equation)</option>
            </select>
          </label>
        )}
      </div>
      {sort && (
        <div className="space-y-2">
          <div className="text-sm font-semibold">Groups</div>
          {item.bins.map((b, i) => (
            <div key={b.id} className="flex gap-2">
              <input className={field} value={b.label} onChange={(e) => up({ bins: item.bins.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} aria-label={`Group ${i + 1} name`} />
              <button type="button" className="px-2 text-ink/50 hover:text-red-700 disabled:opacity-20" disabled={item.bins.length <= 2} onClick={() => up({ bins: item.bins.filter((_, j) => j !== i), answer: Object.fromEntries(Object.entries(item.answer).map(([t, bin]) => [t, bin === b.id ? item.bins.find((x) => x.id !== b.id).id : bin])) })} aria-label="Remove group">✕</button>
            </div>
          ))}
          {item.bins.length < 4 && <button type="button" className="text-sm font-semibold underline" onClick={() => up({ bins: [...item.bins, { id: newId('b', item.bins), label: '' }] })}>+ Add a group</button>}
        </div>
      )}
      <div className="space-y-2">
        <div className="text-sm font-semibold">Tiles <span className="font-normal text-ink/60">{sort ? '(and the group each belongs in)' : '(and the place of each in the answer; leave a tile out to make it a distractor)'}</span></div>
        {item.tiles.map((t, i) => (
          <div key={t.id} className="flex gap-2">
            <input className={field} value={t.text} onChange={(e) => up({ tiles: item.tiles.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} aria-label={`Tile ${i + 1}`} />
            {sort ? (
              <select className={`${field} w-40`} value={item.answer[t.id] || ''} onChange={(e) => up({ answer: { ...item.answer, [t.id]: e.target.value } })} aria-label={`Group for tile ${i + 1}`}>
                {item.bins.map((b) => <option key={b.id} value={b.id}>{b.label || b.id}</option>)}
              </select>
            ) : (
              <select className={`${field} w-28`} value={order.indexOf(t.id) + 1} onChange={(e) => setPosition(t.id, Number(e.target.value))} aria-label={`Place of tile ${i + 1}`}>
                <option value={0}>not used</option>
                {Array.from({ length: Math.min(item.tiles.length, order.length + (order.includes(t.id) ? 0 : 1)) }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
              </select>
            )}
            <button type="button" className="px-2 text-ink/50 hover:text-red-700 disabled:opacity-20" disabled={item.tiles.length <= 3} onClick={() => removeTile(i)} aria-label="Remove tile">✕</button>
          </div>
        ))}
        {item.tiles.length < 12 && <button type="button" className="text-sm font-semibold underline" onClick={() => { const id = newId('t', item.tiles); up({ tiles: [...item.tiles, { id, text: '' }], answer: sort ? { ...item.answer, [id]: item.bins[0].id } : item.answer }); }}>+ Add a tile</button>}
      </div>
    </div>
  );
}

const DEFAULT_GRAPH = {
  points: { kind: 'points', x: { min: 0, max: 10, step: 1 }, y: { min: 0, max: 10, step: 1 } },
  line: { kind: 'line', x: { min: -5, max: 5, step: 1 }, y: { min: -5, max: 5, step: 1 } },
  numberline: { kind: 'numberline', x: { min: 0, max: 1, step: 0.25, denominator: 4 } },
  bars: { kind: 'bars', categories: ['A', 'B', 'C'], y: { min: 0, max: 10, step: 1 } },
  lineplot: { kind: 'lineplot', ticks: ['1', '2', '3', '4'] },
};

function AxisEditor({ name, axis, onChange }) {
  const num = (k) => (e) => onChange({ ...axis, [k]: e.target.value === '' ? '' : Number(e.target.value) });
  return (
    <div className="flex flex-wrap items-end gap-2">
      <span className="w-6 pb-2 font-semibold">{name}</span>
      {['min', 'max', 'step'].map((k) => (
        <label key={k} className="block"><span className="text-xs text-ink/60">{k}</span><input type="number" className={`${field} w-20`} value={axis[k]} onChange={num(k)} /></label>
      ))}
      <label className="block"><span className="text-xs text-ink/60">label</span><input className={`${field} w-36`} value={axis.label || ''} onChange={(e) => onChange({ ...axis, label: e.target.value || undefined })} /></label>
    </div>
  );
}

function GraphEditor({ item, up }) {
  const g = item.graph;
  const setGraph = (graph) => up({ graph });
  const ok = (a) => a && Number(a.step) > 0 && Number(a.max) > Number(a.min) && (Number(a.max) - Number(a.min)) / Number(a.step) <= 40;
  const plane = g.kind === 'points' || g.kind === 'line';
  const valid = g.kind === 'lineplot' ? g.ticks?.length >= 2 : g.kind === 'bars' ? ok(g.y) && g.categories?.length >= 2 : plane ? ok(g.x) && ok(g.y) : ok(g.x);
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-sm font-semibold">Kind of graph</span>
        <select className={`${field} mt-1`} value={g.kind} onChange={(e) => { const graph = DEFAULT_GRAPH[e.target.value]; up({ graph, answer: emptyGraph({ graph }) }); }}>
          {Object.entries(GRAPH_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      {(plane || g.kind === 'numberline') && <AxisEditor name="x" axis={g.x} onChange={(x) => setGraph({ ...g, x })} />}
      {(plane || g.kind === 'bars') && <AxisEditor name="y" axis={g.y} onChange={(y) => setGraph({ ...g, y })} />}
      {g.kind === 'bars' && (
        <label className="block"><span className="text-sm font-semibold">Bars</span>
          <input className={`${field} mt-1`} value={g.categories.join(', ')} onChange={(e) => { const categories = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); up({ graph: { ...g, categories }, answer: categories.map((_, i) => item.answer?.[i] ?? null) }); }} />
        </label>
      )}
      {g.kind === 'lineplot' && (
        <label className="block"><span className="text-sm font-semibold">Marks on the line</span>
          <input className={`${field} mt-1`} value={g.ticks.join(', ')} onChange={(e) => { const ticks = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); up({ graph: { ...g, ticks }, answer: ticks.map((_, i) => item.answer?.[i] || 0) }); }} />
        </label>
      )}
      {g.kind !== 'lineplot' && (
        <label className="block"><span className="text-sm font-semibold">Tolerance</span> <span className="text-xs text-ink/60">how far off a point or bar may be and still count (0 for exact)</span>
          <input type="number" min={0} className={`${field} mt-1 w-24`} value={g.tolerance || 0} onChange={(e) => setGraph({ ...g, tolerance: Number(e.target.value) || undefined })} />
        </label>
      )}
      <div>
        <div className="text-sm font-semibold">The correct answer <span className="font-normal text-ink/60">(place it on the graph the way a student would)</span></div>
        {valid ? <Graph item={item} mode="take" value={item.answer} onChange={(answer) => up({ answer })} /> : <p className="mt-1 text-sm text-amber-700">Fix the axis numbers to see the graph: max above min, a step above 0, and at most 40 steps.</p>}
      </div>
    </div>
  );
}

export default function Editor({ item: original, onSave, onClose }) {
  const [item, setItem] = useState(() => JSON.parse(JSON.stringify(original)));
  const up = (patch) => setItem((it) => ({ ...it, ...patch }));
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} className="w-[min(1100px,96vw)] rounded-2xl p-0 backdrop:bg-ink/50">
      <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <h2 className="font-display text-xl font-bold">{original.own && !original.stem ? 'Write a question' : 'Edit question'} <span className="chip ml-2">{TYPES[item.type]?.short}</span></h2>
        <button type="button" className="text-2xl text-ink/50 hover:text-ink" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div className="grid max-h-[75vh] gap-6 overflow-y-auto px-6 py-5 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">Question</span>
            <textarea className={`${field} mt-1`} rows={5} value={item.stem} onChange={(e) => up({ stem: e.target.value })} />
            <span className="text-xs text-ink/50">**bold**, *italic*, math between dollar signs like $\frac{'{3}{4}'}$, a blank line for a new paragraph.</span>
          </label>

          {(item.type === 'multiple-choice' || item.type === 'multi-select') && (
            <ChoiceEditor choices={item.choices} answer={item.answer} multi={item.type === 'multi-select'} onChange={up} />
          )}

          {item.type === 'numeric' && (
            <label className="block">
              <span className="text-sm font-semibold">Accepted answers</span>
              <input className={`${field} mt-1`} value={item.answer.join(', ')} onChange={(e) => up({ answer: e.target.value.split(',').map((s) => s.trim()) })} />
              <span className="text-xs text-ink/50">Separate with commas, e.g. 3/4, 0.75. Equal numbers count as correct.</span>
            </label>
          )}

          {item.type === 'matching-table' && (
            <div className="space-y-2">
              <label className="block">
                <span className="text-sm font-semibold">Columns</span>
                <input className={`${field} mt-1`} value={item.columns.join(', ')} onChange={(e) => up({ columns: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
              </label>
              <div className="text-sm font-semibold">Rows and the right column for each</div>
              {item.rows.map((r, i) => (
                <div key={r.id} className="flex gap-2">
                  <input className={field} value={r.text} onChange={(e) => up({ rows: item.rows.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                  <select className={`${field} w-36`} value={item.answer[r.id] || ''} onChange={(e) => up({ answer: { ...item.answer, [r.id]: e.target.value } })}>
                    {item.columns.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <button type="button" className="px-2 text-ink/50 hover:text-red-700 disabled:opacity-20" disabled={item.rows.length <= 2} onClick={() => up({ rows: item.rows.filter((_, j) => j !== i) })} aria-label="Remove row">✕</button>
                </div>
              ))}
              <button type="button" className="text-sm font-semibold underline" onClick={() => { const id = `r${Date.now() % 100000}`; up({ rows: [...item.rows, { id, text: '' }], answer: { ...item.answer, [id]: item.columns[0] } }); }}>+ Add a row</button>
            </div>
          )}

          {item.type === 'hot-text' && (
            <div className="space-y-2">
              <div className="text-sm font-semibold">Sentences students choose from <span className="font-normal text-ink/60">(check the correct ones)</span></div>
              {item.selectable.map((s, i) => (
                <div key={s.id} className="flex items-center gap-2">
                  <input type="checkbox" className="h-5 w-5 accent-ink" checked={item.answer.includes(s.id)} onChange={() => up({ answer: item.answer.includes(s.id) ? item.answer.filter((a) => a !== s.id) : [...item.answer, s.id] })} aria-label={`Sentence ${i + 1} is correct`} />
                  <input className={field} value={s.text} onChange={(e) => up({ selectable: item.selectable.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                </div>
              ))}
              <button type="button" className="text-sm font-semibold underline" onClick={() => up({ selectable: [...item.selectable, { id: `s${Date.now() % 100000}`, text: '' }] })}>+ Add a sentence</button>
            </div>
          )}

          {item.type === 'drag-drop' && <DragEditor item={item} up={up} />}
          {item.type === 'graphing' && <GraphEditor item={item} up={up} />}

          {item.type === 'ebsr' && item.parts.map((p, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-ink/5 p-3">
              <label className="block">
                <span className="text-sm font-semibold">Part {i === 0 ? 'A' : 'B'}</span>
                <textarea className={`${field} mt-1`} rows={2} value={p.stem} onChange={(e) => up({ parts: item.parts.map((x, j) => (j === i ? { ...x, stem: e.target.value } : x)) })} />
              </label>
              <ChoiceEditor choices={p.choices} answer={p.answer} multi={Array.isArray(p.answer)} onChange={(patch) => up({ parts: item.parts.map((x, j) => (j === i ? { ...x, ...patch } : x)) })} />
            </div>
          ))}

          {(item.type === 'short-text' || item.type === 'full-write' || item.rubric) && (
            <label className="block">
              <span className="text-sm font-semibold">Scoring guide</span>
              <textarea className={`${field} mt-1`} rows={4} value={item.rubric || ''} onChange={(e) => up({ rubric: e.target.value })} />
            </label>
          )}

          <div className="flex flex-wrap gap-3">
            <label className="block">
              <span className="text-sm font-semibold">Standard</span>
              <input className={`${field} mt-1 w-44`} value={(item.standards || []).join(', ')} onChange={(e) => up({ standards: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Depth of knowledge</span>
              <select className={`${field} mt-1 w-28`} value={item.dok} onChange={(e) => up({ dok: Number(e.target.value) })}>
                {[1, 2, 3, 4].map((d) => <option key={d} value={d}>DOK {d}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-ink/60">Preview with answer</div>
          <div className="mt-2 rounded-xl border border-ink/10 bg-paper p-4">
            {item.stem ? <Question item={item} mode="key" /> : <p className="text-ink/50">Start typing the question to see it here.</p>}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-3 border-t border-ink/10 px-6 py-4">
        <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-primary" disabled={!item.stem.trim()} onClick={() => onSave({ ...item, edited: true })}>Save question</button>
      </div>
    </dialog>
  );
}
