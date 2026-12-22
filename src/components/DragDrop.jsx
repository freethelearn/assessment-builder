// Drag and drop, in two modes:
//   sort  - put each tile in a group (bins)
//   order - put tiles in numbered steps, or in a row to build an equation
// Dragging is never the only way. Every tile is a button: select it (click,
// tap, Enter or Space), then select where it goes. Dragging with a mouse or a
// finger does the same thing in one motion.
import { useRef, useState } from 'react';
import { InlineMarkup } from '../lib/markup.jsx';
import { slotCount } from '../lib/graph.js';

const tileText = (item, id) => item.tiles.find((t) => t.id === id)?.text ?? '';
const plainText = (s) => String(s || '').replace(/\$([^$]+)\$/g, '$1').replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\*+/g, '');

function where(item, value, id) {
  if (item.mode === 'sort') return value?.[id] ? `bin:${value[id]}` : 'bank';
  const i = (value || []).indexOf(id);
  return i >= 0 ? `slot:${i}` : 'bank';
}

function placeTile(item, value, id, target) {
  if (item.mode === 'sort') {
    const next = { ...(value || {}) };
    if (target === 'bank') delete next[id];
    else next[id] = target.slice(4);
    return next;
  }
  const n = slotCount(item);
  const next = Array.from({ length: n }, (_, i) => (value || [])[i] || null);
  const from = next.indexOf(id);
  if (target === 'bank') {
    if (from >= 0) next[from] = null;
    return next;
  }
  const to = Number(target.slice(5));
  const other = next[to];
  next[to] = id;
  if (from >= 0 && from !== to) next[from] = other || null;
  return next;
}

function Tile({ id, text, selected, onActivate, onPointerDown, label, row }) {
  return (
    <button
      type="button"
      data-tile={id}
      aria-pressed={selected}
      aria-label={label}
      onClick={onActivate}
      onPointerDown={onPointerDown}
      style={{ touchAction: 'none' }}
      className={`select-none rounded-lg border-2 px-3 py-2 text-left font-medium shadow-sm transition ${row ? 'min-w-[2.75rem] text-center text-lg' : ''} ${selected ? 'border-ink bg-brand ring-2 ring-ink ring-offset-2' : 'border-ink/30 bg-white hover:border-ink'}`}
    >
      <InlineMarkup text={text} />
    </button>
  );
}

function TakeDrag({ item, value, onChange }) {
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState('');
  const [ghost, setGhost] = useState(null);
  const drag = useRef(null);
  const suppress = useRef(false);
  const sort = item.mode === 'sort';
  const row = item.layout === 'row';
  const n = slotCount(item);
  const slots = Array.from({ length: n }, (_, i) => (value || [])[i] || null);
  const placed = new Set(sort ? Object.keys(value || {}) : slots.filter(Boolean));
  const bank = item.tiles.filter((t) => !placed.has(t.id));
  const targetName = (target) => (target === 'bank' ? 'the tile bank' : target.startsWith('bin:') ? `the group ${plainText(item.bins.find((b) => b.id === target.slice(4))?.label)}` : `${row ? 'box' : 'step'} ${Number(target.slice(5)) + 1}`);

  const put = (id, target) => {
    onChange(placeTile(item, value, id, target));
    setSelected(null);
    setMsg(`${plainText(tileText(item, id))} moved to ${targetName(target)}.`);
  };
  const activateTile = (id) => {
    if (suppress.current) { suppress.current = false; return; }
    if (selected === id) { setSelected(null); setMsg('Tile not selected.'); return; }
    const at = where(item, value, id);
    if (selected && !sort && at.startsWith('slot:')) return put(selected, at);
    setSelected(id);
    setMsg(`${plainText(tileText(item, id))} selected. Now choose where it goes.`);
  };
  const activateTarget = (target) => {
    if (!selected) { setMsg('Select a tile first, then choose where it goes.'); return; }
    put(selected, target);
  };

  const onPointerDown = (id) => (e) => {
    if (e.button != null && e.button !== 0) return;
    drag.current = { id, x: e.clientX, y: e.clientY, moved: false, pointerId: e.pointerId };
    const move = (ev) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 6) return;
      d.moved = true;
      ev.preventDefault();
      setGhost({ id, x: ev.clientX, y: ev.clientY });
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = drag.current;
      drag.current = null;
      setGhost(null);
      if (!d?.moved) return;
      suppress.current = true;
      setTimeout(() => { suppress.current = false; }, 0);
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const target = el?.closest?.('[data-drop]')?.getAttribute('data-drop');
      if (target) put(d.id, target);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const tile = (t, at) => (
    <Tile
      key={t.id}
      id={t.id}
      text={t.text}
      row={row}
      selected={selected === t.id}
      onActivate={() => activateTile(t.id)}
      onPointerDown={onPointerDown(t.id)}
      label={`${plainText(t.text)}${at ? `, in ${at}` : ''}`}
    />
  );

  return (
    <div className="mt-3 space-y-4">
      <p className="text-sm text-ink/70">Drag each tile to where it goes, or select a tile and then select its place.</p>
      <div data-drop="bank" className="rounded-xl border-2 border-dashed border-ink/25 bg-ink/[0.03] p-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-ink/60">
          <span id={`${item.id}-bank`}>Tiles</span>
          {selected && placed.has(selected) && (
            <button type="button" className="btn-small normal-case tracking-normal underline" onClick={() => activateTarget('bank')}>Put the selected tile back</button>
          )}
        </div>
        <div role="group" aria-labelledby={`${item.id}-bank`} className="flex min-h-[2.75rem] flex-wrap gap-2">
          {bank.length ? bank.map((t) => tile(t)) : <span className="self-center text-sm text-ink/50">Every tile is placed.</span>}
        </div>
      </div>

      {sort ? (
        <div className={`grid gap-3 ${item.bins.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {item.bins.map((b) => {
            const inBin = item.tiles.filter((t) => value?.[t.id] === b.id);
            return (
              <div key={b.id} data-drop={`bin:${b.id}`} className={`flex min-h-[8rem] flex-col rounded-xl border-2 p-3 ${selected ? 'border-ink/60 bg-brand/10' : 'border-ink/20 bg-white'}`}>
                <div className="mb-2 font-semibold"><InlineMarkup text={b.label} /></div>
                <div role="group" aria-label={`Tiles in ${plainText(b.label)}`} className="flex flex-1 flex-wrap content-start gap-2">
                  {inBin.map((t) => tile(t, plainText(b.label)))}
                </div>
                <button type="button" aria-disabled={!selected} onClick={() => activateTarget(`bin:${b.id}`)} className={`mt-3 rounded-lg border-2 border-dashed px-3 py-2 text-sm font-semibold ${selected ? 'border-ink text-ink hover:bg-brand/30' : 'border-ink/20 text-ink/45'}`}>
                  Put here<span className="sr-only">: {plainText(b.label)}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/60" aria-hidden>{row ? 'Your answer' : 'In order'}</div>
        <ol className={row ? 'flex flex-wrap items-center gap-2 rounded-xl border-2 border-ink/15 bg-white p-3' : 'space-y-2'} aria-label={row ? 'Answer boxes' : 'Steps in order'}>
          {slots.map((id, i) => (
            <li key={i} data-drop={`slot:${i}`} className={`flex items-center gap-2 ${row ? '' : 'rounded-xl border-2 border-ink/15 bg-white p-2'}`}>
              {!row && <span className="w-7 shrink-0 text-center font-display font-bold">{i + 1}</span>}
              {id ? tile(item.tiles.find((t) => t.id === id), `${row ? 'box' : 'step'} ${i + 1}`) : (
                <button type="button" onClick={() => activateTarget(`slot:${i}`)} aria-label={`${row ? 'Box' : 'Step'} ${i + 1}, empty. Put the selected tile here.`}
                  className={`rounded-lg border-2 border-dashed ${row ? 'h-11 w-14' : 'h-11 flex-1'} ${selected ? 'border-ink bg-brand/20' : 'border-ink/25'}`} />
              )}
            </li>
          ))}
        </ol>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{msg}</p>
      {ghost && (
        <div aria-hidden className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-ink bg-brand px-3 py-2 font-medium shadow-lg" style={{ left: ghost.x, top: ghost.y }}>
          <InlineMarkup text={tileText(item, ghost.id)} />
        </div>
      )}
    </div>
  );
}

function PaperDrag({ item }) {
  const sort = item.mode === 'sort';
  const row = item.layout === 'row';
  const n = slotCount(item);
  if (sort) {
    return (
      <div className="mt-3 space-y-3">
        <p className="text-sm italic text-ink/70">Write each word or phrase in the box where it belongs, or cut out the tiles and glue them in.</p>
        <div className="flex flex-wrap gap-2">
          {item.tiles.map((t) => <span key={t.id} className="rounded border-2 border-dashed border-ink/60 px-3 py-1.5"><InlineMarkup text={t.text} /></span>)}
        </div>
        <div className={`grid gap-3 ${item.bins.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {item.bins.map((b) => (
            <div key={b.id} className="min-h-[9rem] rounded border-2 border-ink/70 p-2">
              <div className="border-b border-ink/40 pb-1 font-semibold"><InlineMarkup text={b.label} /></div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  const extra = item.tiles.length > n;
  if (row) {
    return (
      <div className="mt-3 space-y-3">
        <p className="text-sm italic text-ink/70">Write one tile in each box.{extra ? ' Not every tile is used.' : ''}</p>
        <div className="flex flex-wrap gap-2">
          {item.tiles.map((t) => <span key={t.id} className="min-w-[2.5rem] rounded border-2 border-dashed border-ink/60 px-3 py-1.5 text-center"><InlineMarkup text={t.text} /></span>)}
        </div>
        <div className="flex flex-wrap gap-2">{Array.from({ length: n }, (_, i) => <span key={i} className="inline-block h-11 w-14 rounded border-2 border-ink/70" />)}</div>
      </div>
    );
  }
  return (
    <div className="mt-3">
      <p className="text-sm italic text-ink/70">Number the steps from 1 to {n} in order.{extra ? ' Leave the ones you do not use blank.' : ''}</p>
      <ul className="mt-2 space-y-2">
        {item.tiles.map((t) => (
          <li key={t.id} className="flex items-start gap-3">
            <span className="inline-block h-8 w-10 shrink-0 rounded border-2 border-ink/70" />
            <span className="pt-1"><InlineMarkup text={t.text} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function KeyDrag({ item, value }) {
  const answer = value || item.answer;
  if (item.mode === 'sort') {
    return (
      <div className={`mt-3 grid gap-3 ${item.bins.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {item.bins.map((b) => (
          <div key={b.id} className="rounded-lg border-2 border-ink/50 p-2">
            <div className="border-b border-ink/30 pb-1 font-semibold"><InlineMarkup text={b.label} /></div>
            <ul className="mt-1 space-y-0.5">
              {item.tiles.filter((t) => answer[t.id] === b.id).map((t) => <li key={t.id}><InlineMarkup text={t.text} /></li>)}
            </ul>
          </div>
        ))}
      </div>
    );
  }
  const seqText = (seq) => seq.map((id) => tileText(item, id));
  const unused = item.tiles.filter((t) => !answer.includes(t.id));
  return (
    <div className="mt-3">
      {item.layout === 'row' ? (
        <p className="flex flex-wrap gap-2 font-semibold">{seqText(answer).map((t, i) => <span key={i} className="rounded border-2 border-ink/60 px-2 py-0.5"><InlineMarkup text={t} /></span>)}</p>
      ) : (
        <ol className="list-decimal space-y-0.5 pl-6 font-semibold">{seqText(answer).map((t, i) => <li key={i}><InlineMarkup text={t} /></li>)}</ol>
      )}
      {(item.alsoAccept || []).map((seq, i) => <p key={i} className="mt-1 text-sm">Also correct: {seqText(seq).map((t, j) => <span key={j}>{j > 0 && ' '}<InlineMarkup text={t} /></span>)}</p>)}
      {unused.length > 0 && <p className="mt-1 text-sm text-ink/70">Not used: {unused.map((t, j) => <span key={t.id}>{j > 0 && ', '}<InlineMarkup text={t.text} /></span>)}</p>}
    </div>
  );
}

export default function DragDrop({ item, mode, value, onChange }) {
  if (mode === 'take') return <TakeDrag item={item} value={value} onChange={onChange} />;
  if (mode === 'key') return <KeyDrag item={item} />;
  return <PaperDrag item={item} />;
}
