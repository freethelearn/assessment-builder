// Step 1: what the assessment covers and how long it is.
import { useMemo, useState } from 'react';
import { SUBJECT_NAME } from '../lib/content.js';
import { MATH_DOMAINS, domainOf } from '../lib/types.js';
import { codeCompare } from '../lib/plan.js';
import { gradeLabel, gradeShort, isYoung } from '../lib/grades.js';

function GradeNote({ grade }) {
  if (isYoung(grade)) {
    return (
      <p className="mt-3 rounded-xl bg-brand/25 px-4 py-3 text-sm">
        <strong>CAASPP does not test {grade === 'K' ? 'kindergarten' : `grade ${grade}`}.</strong> These questions follow the CAASPP claims, targets and question types moved down to the {grade === 'K' ? 'kindergarten' : `grade ${grade}`} Common Core standards. They are practice for the same kinds of thinking, not a state test. For young students the student view reads questions aloud and has pictures, a number keypad and larger print.
      </p>
    );
  }
  if (grade === 11) {
    return <p className="mt-3 rounded-xl bg-ink/5 px-4 py-3 text-sm">Grade 11 follows the Smarter Balanced high school blueprint. Math standards are grouped by high school conceptual category.</p>;
  }
  return null;
}

function Stepper({ value, min, max, onChange }) {
  return (
    <div className="inline-flex items-center rounded-xl border-2 border-ink/15 bg-white">
      <button type="button" className="h-12 w-12 text-2xl font-bold disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Fewer questions">−</button>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        aria-label="Number of questions"
        onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        className="h-12 w-16 border-x-2 border-ink/15 text-center font-display text-xl font-bold focus:outline-none"
      />
      <button type="button" className="h-12 w-12 text-2xl font-bold disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="More questions">+</button>
    </div>
  );
}

function Section({ n, title, hint, children }) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
      <div className="flex items-baseline gap-3">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand font-display text-sm font-bold">{n}</span>
        <div>
          <h2 className="font-display text-xl font-bold">{title}</h2>
          {hint && <p className="text-sm text-ink/60">{hint}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function MathScope({ blueprint, bank, scope, setScope }) {
  const domains = useMemo(() => {
    const byDomain = new Map();
    const c1 = blueprint.claims.find((c) => c.claim === 'm-c1');
    for (const t of c1?.targets || []) for (const s of t.standards) {
      const d = domainOf(s.code);
      if (!byDomain.has(d)) byDomain.set(d, new Map());
      byDomain.get(d).set(s.code, s.text);
    }
    return [...byDomain.entries()].map(([d, m]) => ({ d, standards: [...m.entries()].sort((a, b) => codeCompare(a[0], b[0])) }));
  }, [blueprint]);
  const counts = useMemo(() => {
    const m = {};
    for (const it of bank) if (it.claim === 'm-c1') for (const s of it.standards) m[s] = (m[s] || 0) + 1;
    return m;
  }, [bank]);
  const [open, setOpen] = useState(null);
  const sel = new Set(scope.standards);
  const toggle = (codes, on) => {
    const next = new Set(sel);
    for (const c of codes) on ? next.add(c) : next.delete(c);
    setScope({ ...scope, standards: [...next] });
  };

  return (
    <div className="space-y-3">
      {domains.map(({ d, standards }) => {
        const codes = standards.map(([c]) => c);
        const nOn = codes.filter((c) => sel.has(c)).length;
        const all = nOn === codes.length;
        return (
          <div key={d} className={`rounded-xl border-2 ${nOn ? 'border-ink/40' : 'border-ink/10'}`}>
            <div className="flex items-center gap-3 px-4 py-3">
              <input type="checkbox" className="h-5 w-5 accent-ink" checked={all} ref={(el) => el && (el.indeterminate = nOn > 0 && !all)} onChange={() => toggle(codes, !all)} aria-label={`All of ${MATH_DOMAINS[d] || d}`} />
              <button type="button" className="flex flex-1 items-center justify-between text-left" onClick={() => setOpen(open === d ? null : d)} aria-expanded={open === d}>
                <span>
                  <span className="font-semibold">{MATH_DOMAINS[d] || d}</span>
                  <span className="ml-2 text-sm text-ink/50">{d}</span>
                </span>
                <span className="text-sm text-ink/60">{nOn ? `${nOn} of ${codes.length} ${codes.length === 1 ? "standard" : "standards"}` : `${codes.length} ${codes.length === 1 ? "standard" : "standards"}`} <span aria-hidden>{open === d ? '▴' : '▾'}</span></span>
              </button>
            </div>
            {open === d && (
              <ul className="space-y-1 border-t border-ink/10 px-4 py-3">
                {standards.map(([code, text]) => (
                  <li key={code}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-ink/5">
                      <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={sel.has(code)} onChange={() => toggle([code], !sel.has(code))} />
                      <span className="flex-1 text-sm"><span className="font-semibold">{code}</span> {text}</span>
                      <span className="shrink-0 text-xs text-ink/50">{counts[code] ? `${counts[code]} question${counts[code] === 1 ? "" : "s"}` : "none yet"}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-xl bg-ink/5 px-4 py-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-ink" checked={scope.reasoning} onChange={() => setScope({ ...scope, reasoning: !scope.reasoning })} />
        <span>
          <span className="font-semibold">Include problem solving and reasoning questions</span>
          <span className="block text-sm text-ink/60">CAASPP gives about a third of its math questions to word problems, explaining reasoning and modeling (Claims 2 to 4). These use the standards you picked.</span>
        </span>
      </label>
    </div>
  );
}

function ElaScope({ passages, bank, scope, setScope }) {
  const count = (pred) => bank.filter(pred).length;
  const sel = new Set(scope.parts);
  const toggle = (k) => {
    const next = new Set(sel);
    next.has(k) ? next.delete(k) : next.add(k);
    setScope({ ...scope, parts: [...next] });
  };
  const options = [
    ...passages.map((p) => {
      const words = p.paragraphs.join(' ').split(/\s+/).length;
      const listening = p.kind === 'listening';
      return {
        k: p.id,
        title: p.title,
        kind: listening ? 'Listening' : p.form === 'drama' ? 'Play' : p.form === 'poem' ? 'Poem' : p.kind === 'literary' ? 'Story' : 'Article',
        hint: listening ? `Students hear it read aloud, about ${Math.max(1, Math.round(words / 140))} minute${Math.round(words / 140) > 1 ? 's' : ''}` : `${p.kind === 'literary' ? 'Literary' : 'Informational'} passage, ${words} words`,
        n: count((it) => it.passage === p.id),
      };
    }),
    { k: 'writing', title: 'Writing: revise and edit', kind: 'Writing', hint: 'Short student drafts to improve: introductions, transitions, word choice, grammar', n: count((it) => it.claim === 'e-c2' && it.type !== 'full-write') },
    { k: 'research', title: 'Research', kind: 'Research', hint: 'Choosing and using sources', n: count((it) => it.claim === 'e-c4') },
  ];
  const writes = count((it) => it.type === 'full-write');
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.k} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${sel.has(o.k) ? 'border-ink bg-brand/20' : 'border-ink/10 hover:border-ink/30'} ${o.n ? '' : 'opacity-50'}`}>
            <input type="checkbox" className="mt-1 h-5 w-5 accent-ink" disabled={!o.n} checked={sel.has(o.k)} onChange={() => toggle(o.k)} />
            <span className="flex-1">
              <span className="chip">{o.kind}</span>
              <span className="mt-1 block font-semibold">{o.title}</span>
              <span className="block text-sm text-ink/60">{o.hint}</span>
              <span className="mt-1 block text-xs text-ink/50">{o.n} questions in the bank</span>
            </span>
          </label>
        ))}
      </div>
      {writes > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-ink/5 px-4 py-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-ink" checked={scope.fullWrite} onChange={() => setScope({ ...scope, fullWrite: !scope.fullWrite })} />
          <span>
            <span className="font-semibold">Add a full writing task</span>
            <span className="block text-sm text-ink/60">An essay or narrative, like the CAASPP performance task. It counts as one of your questions.</span>
          </span>
        </label>
      )}
    </div>
  );
}

export default function Setup({ config, state, set, blueprint, bank, passages, poolSize, onBuild, onOpenFile }) {
  const { subject, grade, n } = state;
  const ready = poolSize > 0;
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight">Build a common assessment</h1>
          <p className="mt-2 text-ink/70">Pick the grade and what it covers. The builder chooses a CAASPP-style mix of questions you can then swap, edit and reorder.</p>
        </div>
        <label className="btn-quiet btn-small cursor-pointer">
          Open a saved assessment
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => e.target.files[0] && onOpenFile(e.target.files[0])} />
        </label>
      </div>

      <Section n={1} title="Subject and grade">
        <div className="flex flex-wrap gap-2">
          {config.subjects.map((s) => (
            <button key={s} type="button" onClick={() => set({ subject: s })} className={`btn ${subject === s ? 'bg-ink text-paper' : 'border-2 border-ink/15 bg-white'}`} aria-pressed={subject === s}>{SUBJECT_NAME[s]}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {config.grades.map((g) => (
            <button key={g} type="button" onClick={() => set({ grade: g })} className={`h-12 w-14 rounded-xl font-display text-lg font-bold ${grade === g ? 'bg-brand ring-2 ring-ink' : 'border-2 border-ink/15 bg-white'}`} aria-pressed={grade === g} aria-label={gradeLabel(g)}>{gradeShort(g)}</button>
          ))}
        </div>
        <GradeNote grade={grade} />
      </Section>

      <Section n={2} title="What it covers" hint={subject === 'math' ? 'Choose a whole domain, or open one to pick standards.' : 'Choose the passages and parts to include.'}>
        {!blueprint ? (
          <p className="text-ink/60">Loading…</p>
        ) : bank.length === 0 ? (
          <p className="rounded-xl bg-ink/5 p-4 text-ink/70">There are no questions for this grade yet. Questions are being added grade by grade.</p>
        ) : subject === 'math' ? (
          <MathScope blueprint={blueprint} bank={bank} scope={state.mathScope} setScope={(mathScope) => set({ mathScope })} />
        ) : (
          <ElaScope passages={passages} bank={bank} scope={state.elaScope} setScope={(elaScope) => set({ elaScope })} />
        )}
      </Section>

      <Section n={3} title="How many questions" hint={ready ? `Up to ${poolSize} for what you picked. A unit assessment is usually 10 to 20.` : 'Pick what it covers first.'}>
        <div className="flex flex-wrap items-center gap-4">
          <Stepper value={Math.min(n, Math.max(poolSize, 1))} min={1} max={Math.max(poolSize, 1)} onChange={(v) => set({ n: v })} />
          <button type="button" className="btn-primary" disabled={!ready} onClick={onBuild}>Build my assessment →</button>
        </div>
      </Section>
    </div>
  );
}
