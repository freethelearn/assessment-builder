// Step 2: the assessment itself. Swap, edit, remove, reorder and add
// questions, with a running comparison to CAASPP.
import { useState } from 'react';
import Question, { Passage } from '../components/Question.jsx';
import { TYPES, CLAIM_SHORT, blankItem } from '../lib/types.js';
import { balance, swapCandidates } from '../lib/plan.js';

function Meter({ items, shares, subject }) {
  const b = balance(items, shares);
  const total = items.length || 1;
  return (
    <aside className="space-y-5 rounded-2xl border border-ink/10 bg-white p-5 text-sm shadow-sm">
      <div>
        <h3 className="font-display text-lg font-bold">Compared with CAASPP</h3>
        <p className="text-ink/60">How this assessment's question types line up with the state test's mix for this grade.</p>
      </div>
      <div className="space-y-2">
        {b.typeRows.filter((r) => r.count || r.target >= 0.5).map((r) => {
          const off = Math.abs(r.count - r.target) > Math.max(1, r.target * 0.5);
          return (
            <div key={r.type}>
              <div className="flex justify-between">
                <span>{TYPES[r.type]?.short || r.type}</span>
                <span className={off ? 'font-semibold text-amber-700' : 'text-ink/70'}>{r.count} <span className="text-ink/40">/ about {Math.round(r.target)}</span></span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-ink/10">
                <div className={`h-2 rounded-full ${off ? 'bg-amber-500' : 'bg-ink'}`} style={{ width: `${Math.min(100, (r.count / total) * 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div>
        <div className="font-semibold">Claims</div>
        <ul className="mt-1 space-y-0.5 text-ink/70">
          {Object.entries(b.byClaim).sort().map(([c, k]) => <li key={c} className="flex justify-between"><span>{CLAIM_SHORT[c] || c}</span><span>{k}</span></li>)}
        </ul>
      </div>
      <div>
        <div className="font-semibold">Depth of knowledge</div>
        <div className="mt-1 flex gap-2">
          {[1, 2, 3, 4].filter((d) => d < 4 || b.byDok[d]).map((d) => <span key={d} className="chip">DOK {d}: {b.byDok[d] || 0}</span>)}
        </div>
      </div>
      {subject === 'math' && (
        <div>
          <div className="font-semibold">Standards covered</div>
          <p className="mt-1 leading-6 text-ink/70">{b.standards.join(', ') || 'None yet'}</p>
        </div>
      )}
    </aside>
  );
}

function Card({ item, index, total, passage, onSwap, canSwap, onEdit, onRemove, onMove, dragProps }) {
  return (
    <li className="rounded-2xl border border-ink/10 bg-white shadow-sm" {...dragProps}>
      {passage && (
        <details className="border-b border-ink/10 px-5 py-3">
          <summary className="cursor-pointer text-sm font-semibold">{passage.kind === 'listening' ? 'Listening' : 'Passage'}: {passage.title} <span className="font-normal text-ink/60">{passage.kind === 'listening' ? '(students hear it read aloud; the script is in the answer key)' : '(shown once, before its questions)'}</span></summary>
          <div className="mt-3 max-h-96 overflow-y-auto pr-2"><Passage passage={passage} compact /></div>
        </details>
      )}
      <div className="flex items-center gap-2 border-b border-ink/10 px-3 py-2">
        <button
          type="button"
          className="cursor-grab rounded-lg px-2 py-1 text-lg text-ink/50 hover:bg-ink/5 active:cursor-grabbing"
          aria-label={`Move question ${index + 1}. Use the up and down arrow keys.`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && index > 0) { e.preventDefault(); onMove(index, index - 1); }
            if (e.key === 'ArrowDown' && index < total - 1) { e.preventDefault(); onMove(index, index + 1); }
          }}
        >⠿</button>
        <span className="chip bg-brand/40 text-ink">{TYPES[item.type]?.short}</span>
        {(item.standards || []).slice(0, 2).map((s) => <span key={s} className="chip">{s}</span>)}
        <span className="chip">DOK {item.dok}</span>
        {item.own && <span className="chip">Your question</span>}
        {item.edited && !item.own && <span className="chip">Edited</span>}
        <span className="flex-1" />
        <button type="button" className="btn-small hover:bg-ink/5 disabled:opacity-30" disabled={!canSwap} onClick={onSwap} title={canSwap ? 'Replace with another question of the same type' : 'No other questions of this type in what you picked'}>↻ Swap</button>
        <button type="button" className="btn-small hover:bg-ink/5" onClick={onEdit}>✎ Edit</button>
        <button type="button" className="btn-small text-red-700 hover:bg-red-50" onClick={onRemove} aria-label={`Remove question ${index + 1}`}>✕</button>
      </div>
      <div className="px-5 py-4">
        <Question item={item} number={index + 1} mode="key" />
      </div>
    </li>
  );
}

function AddQuestion({ subject, types, pool, used, onAdd, base }) {
  const [type, setType] = useState(null);
  const options = type ? pool.filter((it) => it.type === type && !used.has(it.id)).slice(0, 8) : [];
  return (
    <div className="rounded-2xl border-2 border-dashed border-ink/20 p-5">
      <div className="font-semibold">Add a question</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {types.map((t) => (
          <button key={t} type="button" className={`btn-small ${type === t ? 'bg-ink text-paper' : 'border-2 border-ink/15 bg-white'}`} onClick={() => setType(type === t ? null : t)}>{TYPES[t].short}</button>
        ))}
      </div>
      {type && (
        <div className="mt-4 space-y-3">
          <button type="button" className="btn-brand btn-small" onClick={() => { onAdd(blankItem(type, { subject, ...base })); setType(null); }}>Write my own {TYPES[type].short.toLowerCase()} question</button>
          {options.length > 0 && <p className="text-sm text-ink/60">Or pick one from the bank:</p>}
          {options.map((it) => (
            <button key={it.id} type="button" onClick={() => { onAdd(it); setType(null); }} className="block w-full rounded-xl border border-ink/10 bg-white p-4 text-left hover:border-ink/40">
              <div className="mb-1 flex gap-2">{(it.standards || []).slice(0, 2).map((s) => <span key={s} className="chip">{s}</span>)}<span className="chip">DOK {it.dok}</span></div>
              <Question item={it} mode="paper" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Review({ state, set, pool, shares, passages, onEdit, onNext, onBack }) {
  const { items } = state;
  const used = new Set(items.map((i) => i.id));
  const [dragFrom, setDragFrom] = useState(null);
  const move = (from, to) => {
    const next = [...items];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    set({ items: next });
  };
  const seen = new Set();
  const passageFor = (it) => {
    if (!it.passage || seen.has(it.passage)) return null;
    seen.add(it.passage);
    return passages.find((p) => p.id === it.passage);
  };
  const types = Object.keys(TYPES).filter((t) => pool.some((it) => it.type === t) || (state.subject === 'math' ? ['multiple-choice', 'multi-select', 'numeric', 'matching-table', 'drag-drop', 'graphing', 'short-text'] : Object.keys(TYPES).filter((x) => x !== 'graphing')).includes(t));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" className="text-sm font-semibold text-ink/60 hover:text-ink" onClick={onBack}>← Change what it covers</button>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">Review your questions</h1>
          <p className="text-ink/70">{items.length} questions. Swap any question for another of the same type, edit the wording, or drag ⠿ to reorder.</p>
        </div>
        <button type="button" className="btn-primary" disabled={!items.length} onClick={onNext}>Finish →</button>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <ol className="space-y-4">
            {items.map((it, i) => {
              const candidates = swapCandidates(it, pool, used);
              return (
                <Card
                  key={it.id + i}
                  item={it}
                  index={i}
                  total={items.length}
                  passage={passageFor(it)}
                  canSwap={candidates.length > 0}
                  onSwap={() => { const next = [...items]; next[i] = candidates[0]; set({ items: next }); }}
                  onEdit={() => onEdit(i)}
                  onRemove={() => set({ items: items.filter((_, j) => j !== i) })}
                  onMove={move}
                  dragProps={{
                    draggable: true,
                    onDragStart: () => setDragFrom(i),
                    onDragOver: (e) => e.preventDefault(),
                    onDrop: () => { if (dragFrom != null && dragFrom !== i) move(dragFrom, i); setDragFrom(null); },
                  }}
                />
              );
            })}
          </ol>
          <AddQuestion subject={state.subject} types={types} pool={pool} used={used} onAdd={(it) => set({ items: [...items, it] })} base={{ grade: state.grade, standards: items[0]?.standards || [] }} />
        </div>
        <div className="lg:sticky lg:top-4 lg:self-start">
          <Meter items={items} shares={shares} subject={state.subject} />
        </div>
      </div>
    </div>
  );
}
