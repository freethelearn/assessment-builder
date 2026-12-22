// One question, in three modes:
//   take  - the student answers on screen
//   paper - the printed student copy
//   key   - the printed answer key
import { Markup, InlineMarkup } from '../lib/markup.jsx';
import DragDrop from './DragDrop.jsx';
import Graph from './Graph.jsx';
import { ReadAloud } from './Listen.jsx';
import { TOKEN } from '../lib/pictures.js';

const LETTER = (i) => 'ABCDEF'[i];

// A choice that is only a picture: the choices sit side by side as cards.
const ONE_TOKEN = /\[\[[a-z]+(?::[^\]]*)?\]\]/;
const pictureOnly = (text) => ONE_TOKEN.test(String(text || '')) && String(text).replace(TOKEN, '').trim() === '';

function Choices({ choices, answer, multi, mode, value, onChange, name }) {
  const correct = new Set(Array.isArray(answer) ? answer : [answer]);
  const selected = new Set(multi ? value || [] : value != null ? [value] : []);
  const cards = choices.every((c) => pictureOnly(c.text));
  return (
    <ul className={cards ? 'mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2' : 'mt-3 space-y-2'}>
      {choices.map((c, i) => {
        const isKey = mode === 'key' && correct.has(c.id);
        if (mode === 'take') {
          const on = selected.has(c.id);
          return (
            <li key={c.id}>
              <label className={`flex h-full cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 transition ${on ? 'border-ink bg-brand/25' : 'border-ink/15 bg-white hover:border-ink/40'}`}>
                <input
                  type={multi ? 'checkbox' : 'radio'}
                  name={name}
                  className="mt-1 h-4 w-4 accent-ink"
                  checked={on}
                  onChange={() => {
                    if (!multi) return onChange(c.id);
                    const next = new Set(selected);
                    next.has(c.id) ? next.delete(c.id) : next.add(c.id);
                    onChange([...next]);
                  }}
                />
                <span className="font-semibold">{LETTER(i)}.</span>
                <span className="flex-1"><InlineMarkup text={c.text} /></span>
              </label>
            </li>
          );
        }
        return (
          <li key={c.id} className={`flex items-start gap-3 ${isKey ? 'font-semibold' : ''}`}>
            <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center border-2 border-ink text-xs ${multi ? 'rounded' : 'rounded-full'} ${isKey ? 'bg-ink text-white' : ''}`}>{LETTER(i)}</span>
            <span className="flex-1"><InlineMarkup text={c.text} /></span>
          </li>
        );
      })}
    </ul>
  );
}

function MatchingTable({ item, mode, value = {}, onChange }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="border border-ink/30 bg-ink/5 px-3 py-2" />
            {item.columns.map((c) => <th key={c} className="border border-ink/30 bg-ink/5 px-3 py-2 text-center font-semibold">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {item.rows.map((r) => (
            <tr key={r.id}>
              <td className="border border-ink/30 px-3 py-2"><InlineMarkup text={r.text} /></td>
              {item.columns.map((c) => {
                const on = mode === 'take' ? value[r.id] === c : mode === 'key' && item.answer[r.id] === c;
                return (
                  <td key={c} className="border border-ink/30 px-3 py-2 text-center">
                    {mode === 'take' ? (
                      <input type="radio" aria-label={`${c} for ${r.text}`} className="h-5 w-5 accent-ink" name={`${item.id}-${r.id}`} checked={on} onChange={() => onChange({ ...value, [r.id]: c })} />
                    ) : (
                      <span className={`inline-block h-5 w-5 rounded-full border-2 border-ink ${on ? 'bg-ink' : ''}`} />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HotText({ item, mode, value = [], onChange }) {
  const picked = new Set(mode === 'key' ? item.answer : value);
  if (mode === 'take') {
    return (
      <div className="mt-3 rounded-xl border-2 border-ink/15 bg-white p-4 leading-8">
        {item.selectable.map((s) => {
          const on = picked.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                const next = new Set(picked);
                next.has(s.id) ? next.delete(s.id) : next.add(s.id);
                onChange([...next]);
              }}
              className={`mr-1 rounded px-1 text-left transition ${on ? 'bg-brand ring-2 ring-ink' : 'hover:bg-brand/30'}`}
            >
              <InlineMarkup text={s.text} />
            </button>
          );
        })}
        <p className="mt-2 text-sm text-ink/60">Click a sentence to select it. Click it again to clear it.</p>
      </div>
    );
  }
  return (
    <ul className="mt-3 space-y-2">
      {item.selectable.map((s, i) => (
        <li key={s.id} className={`flex gap-3 ${picked.has(s.id) ? 'font-semibold underline decoration-2' : ''}`}>
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-ink text-xs">{i + 1}</span>
          <span><InlineMarkup text={s.text} /></span>
        </li>
      ))}
    </ul>
  );
}

function Lines({ n }) {
  return (
    <div className="mt-4 space-y-7">
      {Array.from({ length: n }, (_, i) => <div key={i} className="border-b border-ink/40" />)}
    </div>
  );
}

export function typeHint(item) {
  switch (item.type) {
    case 'multi-select': return 'Select all that apply.';
    case 'hot-text': return 'Select the sentence or sentences.';
    case 'matching-table': return 'Choose one answer in each row.';
    case 'drag-drop': return item.mode === 'sort' ? 'Put each tile in the group where it belongs.' : item.layout === 'row' ? 'Put tiles in the boxes.' : 'Put the steps in order.';
    case 'graphing': return '';
    default: return '';
  }
}

// What "Read to me" says: the question, then its choices or rows.
function readParts(item) {
  const list = (cs) => (cs || []).map((c, i) => `${LETTER(i)}. ${c.text}`);
  const out = [item.stem];
  if (item.choices) out.push(...list(item.choices));
  if (item.rows) out.push(...item.rows.map((r) => r.text), `Choose ${item.columns.join(' or ')} for each one.`);
  if (item.parts) for (const p of item.parts) out.push(p.stem, ...list(p.choices));
  if (item.selectable) out.push(...item.selectable.map((x) => x.text));
  if (item.type === 'drag-drop') out.push(item.mode === 'sort' ? `Put each tile in a group: ${(item.bins || []).map((b) => b.label).join(', ')}.` : 'Put the tiles in order.');
  return out;
}

// A number pad for young students: big keys, no keyboard needed.
function Keypad({ value = '', onChange }) {
  const press = (k) => onChange(k === 'del' ? value.slice(0, -1) : (value + k).slice(0, 6));
  return (
    <div className="mt-3 grid w-full max-w-[16rem] grid-cols-3 gap-2" role="group" aria-label="Number keys">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => <button key={k} type="button" className="h-14 rounded-xl border-2 border-ink/20 bg-white font-display text-2xl font-bold hover:border-ink active:bg-brand/40" onClick={() => press(k)}>{k}</button>)}
      <button type="button" className="h-14 rounded-xl border-2 border-ink/20 bg-white text-base font-semibold hover:border-ink" onClick={() => onChange('')} aria-label="Clear">Clear</button>
      <button type="button" className="h-14 rounded-xl border-2 border-ink/20 bg-white font-display text-2xl font-bold hover:border-ink active:bg-brand/40" onClick={() => press('0')}>0</button>
      <button type="button" className="h-14 rounded-xl border-2 border-ink/20 bg-white text-xl font-bold hover:border-ink" onClick={() => press('del')} aria-label="Delete">⌫</button>
    </div>
  );
}

export default function Question({ item, number, mode = 'paper', value, onChange = () => {}, young = false }) {
  const showHint = mode !== 'take' && item.type !== 'drag-drop' && typeHint(item) && !/select|choose|circle/i.test(item.stem);
  return (
    <div className="question">
      <div className="flex gap-3">
        {number != null && <div className="qnum font-display text-lg font-bold">{number}.</div>}
        <div className="min-w-0 flex-1">
          {young && mode === 'take' && <ReadAloud key={`read-${item.id}`} parts={readParts(item)} />}
          <Markup text={item.stem} />
          {showHint && <p className="mt-1 text-sm italic text-ink/70">{typeHint(item)}</p>}

          {item.type === 'multiple-choice' && <Choices name={item.id} choices={item.choices} answer={item.answer} mode={mode} value={value} onChange={onChange} />}
          {item.type === 'multi-select' && <Choices name={item.id} multi choices={item.choices} answer={item.answer} mode={mode} value={value} onChange={onChange} />}
          {item.type === 'matching-table' && <MatchingTable item={item} mode={mode} value={value} onChange={onChange} />}
          {item.type === 'hot-text' && <HotText item={item} mode={mode} value={value} onChange={onChange} />}
          {item.type === 'drag-drop' && <DragDrop key={item.id} item={item} mode={mode} value={value} onChange={onChange} />}
          {item.type === 'graphing' && <Graph key={item.id} item={item} mode={mode} value={value} onChange={onChange} />}

          {item.type === 'ebsr' && item.parts.map((p, i) => {
            const v = value || [];
            return (
              <div key={i} className="mt-4">
                <Markup text={p.stem} className="font-medium" />
                <Choices
                  name={`${item.id}-p${i}`}
                  multi={Array.isArray(p.answer)}
                  choices={p.choices}
                  answer={p.answer}
                  mode={mode}
                  value={v[i]}
                  onChange={(x) => { const next = [...v]; next[i] = x; onChange(next); }}
                />
              </div>
            );
          })}

          {item.type === 'numeric' && (mode === 'take' ? (
            <>
              <input
                type="text"
                inputMode={young ? 'numeric' : 'decimal'}
                aria-label="Your answer"
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                placeholder={young ? 'Your number' : 'Type your answer'}
                className={`mt-3 w-full rounded-xl border-2 border-ink/20 bg-white px-4 py-3 focus:border-ink focus:outline-none ${young ? 'max-w-[16rem] text-center font-display text-3xl font-bold' : 'max-w-xs text-lg'}`}
              />
              {young && <Keypad value={value || ''} onChange={onChange} />}
            </>
          ) : mode === 'key' ? (
            <p className="mt-3"><span className="font-semibold">Answer: </span>{item.answer.map((a, i) => <span key={i}>{i > 0 && ' or '}<InlineMarkup text={/[\\^]/.test(a) ? `$${a}$` : a} /></span>)}</p>
          ) : (
            <div className="mt-4 h-12 w-56 rounded border-2 border-ink/60" />
          ))}

          {(item.type === 'short-text' || item.type === 'full-write') && (mode === 'take' ? (
            <textarea
              aria-label="Your answer"
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              rows={item.type === 'full-write' ? 14 : 5}
              className="mt-3 w-full rounded-xl border-2 border-ink/20 bg-white px-4 py-3 leading-7 focus:border-ink focus:outline-none"
              placeholder="Type your answer"
            />
          ) : mode === 'paper' ? (
            <Lines n={item.type === 'full-write' ? 22 : 6} />
          ) : null)}

          {mode === 'key' && item.rubric && (
            <div className="mt-3 rounded-lg bg-ink/5 p-3 text-sm">
              <div className="font-semibold">Scoring</div>
              <Markup text={item.rubric} />
            </div>
          )}
          {mode === 'key' && item.explanation && <p className="mt-2 text-sm text-ink/75"><InlineMarkup text={item.explanation} /></p>}
        </div>
      </div>
    </div>
  );
}

export function Passage({ passage, compact = false, young = false }) {
  if (!passage) return null;
  if (passage.kind === 'listening') {
    return (
      <article>
        <div className="text-xs font-semibold uppercase tracking-wider text-ink/60">Listening script · students hear this and do not see it</div>
        <h3 className="mt-1 font-display text-2xl font-bold">{passage.title}</h3>
        {passage.intro && <p className="mt-2 italic text-ink/70">{passage.intro}</p>}
        <div className="mt-3 space-y-3 leading-7">
          {passage.paragraphs.map((p, i) => <p key={i}><InlineMarkup text={p} /></p>)}
        </div>
      </article>
    );
  }
  return (
    <article className={compact ? '' : 'passage'}>
      <div className="text-xs font-semibold uppercase tracking-wider text-ink/60">{passage.form === 'drama' ? 'Read the play' : passage.form === 'poem' ? 'Read the poem' : passage.kind === 'literary' ? 'Read the story' : 'Read the article'}</div>
      <h3 className="mt-1 font-display text-2xl font-bold">{passage.title}</h3>
      <div className={`mt-3 space-y-3 ${young ? 'text-xl leading-9' : 'leading-7'}`}>
        {passage.paragraphs.map((p, i) => (
          <p key={i} className="flex gap-3">
            <span className="w-6 shrink-0 text-right text-xs leading-7 text-ink/50">{i + 1}</span>
            <span className={passage.form === 'poem' ? 'whitespace-pre-line' : undefined}><InlineMarkup text={p} /></span>
          </p>
        ))}
      </div>
    </article>
  );
}
