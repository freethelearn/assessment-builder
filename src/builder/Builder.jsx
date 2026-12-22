import { useEffect, useMemo, useState } from 'react';
import { loadConfig, loadBlueprint, loadItems, loadPassages, DEFAULT_CONFIG, SUBJECT_SHORT } from '../lib/content.js';
import { buildAssessment, typeShares } from '../lib/plan.js';
import { gradeLabel, isYoung, normGrade, YOUNG_DIRECTIONS } from '../lib/grades.js';
import { OpenSourceBanner, Logo, Footer } from '../components/Chrome.jsx';
import Setup from './Setup.jsx';
import Review from './Review.jsx';
import Finish from './Finish.jsx';
import Editor from './Editor.jsx';
import PrintDoc from './PrintDoc.jsx';

const STEPS = ['Choose', 'Review', 'Finish'];
const DIRECTIONS = 'Read each question carefully. Show your thinking when the question asks you to explain.';

function inScope(state, bank) {
  if (state.subject === 'math') {
    const sel = new Set(state.mathScope.standards);
    if (!sel.size) return [];
    return bank.filter((it) => {
      const hit = (it.standards || []).some((s) => sel.has(s));
      if (it.claim === 'm-c1') return hit;
      return state.mathScope.reasoning && hit;
    });
  }
  const parts = new Set(state.elaScope.parts);
  return bank.filter((it) => {
    if (it.type === 'full-write') return state.elaScope.fullWrite;
    if (it.passage) return parts.has(it.passage);
    if (it.claim === 'e-c2') return parts.has('writing');
    if (it.claim === 'e-c4') return parts.has('research');
    return false;
  });
}

export default function Builder() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [state, setState] = useState({
    step: 0,
    subject: 'math',
    grade: 3,
    n: 12,
    mathScope: { standards: [], reasoning: true },
    elaScope: { parts: [], fullWrite: false },
    items: [],
    title: '',
    instructions: DIRECTIONS,
    showScore: true,
  });
  const set = (patch) => setState((s) => ({ ...s, ...patch }));
  const [blueprint, setBlueprint] = useState(null);
  const [bank, setBank] = useState([]);
  const [passages, setPassages] = useState([]);
  const [editing, setEditing] = useState(null);
  const [printMode, setPrintMode] = useState('paper');
  const [printTick, setPrintTick] = useState(0);

  useEffect(() => {
    loadConfig().then((c) => {
      setConfig(c);
      setState((s) => ({ ...s, subject: c.subjects.includes(s.subject) ? s.subject : c.subjects[0], grade: c.grades.includes(s.grade) ? s.grade : c.grades[0] }));
    });
  }, []);

  useEffect(() => {
    let live = true;
    setBlueprint(null);
    Promise.all([loadBlueprint(state.subject, state.grade), loadItems(state.subject, state.grade), state.subject === 'ela' ? loadPassages(state.grade) : []]).then(([b, items, ps]) => {
      if (!live) return;
      setBlueprint(b);
      setBank(items);
      setPassages(ps);
    });
    return () => { live = false; };
  }, [state.subject, state.grade]);

  // A new grade or subject starts the scope over.
  useEffect(() => {
    set({ mathScope: { standards: [], reasoning: true }, elaScope: { parts: [], fullWrite: false } });
  }, [state.subject, state.grade]);

  useEffect(() => {
    const warn = (e) => { if (state.items.length) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.items.length]);

  // The print copy is always in the page (hidden on screen), so the browser's
  // own Print command also gives a clean student copy.
  useEffect(() => {
    if (!printTick) return;
    const t = setTimeout(() => window.print(), 100);
    return () => clearTimeout(t);
  }, [printTick]);

  const shares = useMemo(() => (blueprint ? typeShares(blueprint) : {}), [blueprint]);
  const pool = useMemo(() => inScope(state, bank), [state.subject, state.mathScope, state.elaScope, bank]);
  const passageOrder = passages.map((p) => p.id);

  const build = () => {
    const n = Math.min(state.n, pool.length);
    const { items } = buildAssessment({ pool, n, shares, subject: state.subject, passageOrder, fullWrite: state.subject === 'ela' && state.elaScope.fullWrite });
    const young = isYoung(state.grade);
    const oldTitle = /^(Grade \d+|Kindergarten) (Math|ELA) Common Assessment$/.test(state.title);
    set({
      items,
      step: 1,
      title: state.title && !oldTitle ? state.title : `${gradeLabel(state.grade)} ${SUBJECT_SHORT[state.subject]} Common Assessment`,
      instructions: state.instructions === YOUNG_DIRECTIONS || state.instructions === DIRECTIONS ? (young ? YOUNG_DIRECTIONS : DIRECTIONS) : state.instructions,
    });
    window.scrollTo(0, 0);
  };

  const openFile = async (file) => {
    try {
      const a = JSON.parse(await file.text());
      if (!a.items || !a.subject || normGrade(a.grade) == null) throw new Error('not an assessment');
      a.grade = normGrade(a.grade);
      if (a.passages?.length) setPassages((ps) => [...ps.filter((p) => !a.passages.some((x) => x.id === p.id)), ...a.passages]);
      setState((s) => ({ ...s, subject: a.subject, grade: a.grade, items: a.items, title: a.title || '', instructions: a.instructions || '', showScore: a.showScore !== false, step: 1 }));
      // The subject and grade effects reset scope; items are kept.
    } catch {
      alert('That file is not an assessment from this builder.');
    }
  };

  const usedPassages = [...new Set(state.items.map((it) => it.passage).filter(Boolean))].map((id) => passages.find((p) => p.id === id)).filter(Boolean);
  const assessment = { v: 1, title: state.title, subject: state.subject, grade: state.grade, instructions: state.instructions, showScore: state.showScore, passages: usedPassages, items: state.items };

  return (
    <>
      <div className="no-print min-h-screen">
        <OpenSourceBanner config={config} />
        <header className="border-b border-ink/10 bg-paper/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
            <Logo config={config} />
            <nav aria-label="Steps" className="flex items-center gap-1 text-sm">
              {STEPS.map((s, i) => (
                <span key={s} className="flex items-center gap-1">
                  {i > 0 && <span className="text-ink/30">›</span>}
                  <button
                    type="button"
                    disabled={i > state.step || (i > 0 && !state.items.length)}
                    onClick={() => set({ step: i })}
                    className={`rounded-full px-3 py-1 font-semibold ${state.step === i ? 'bg-ink text-paper' : 'text-ink/60 disabled:text-ink/30'}`}
                    aria-current={state.step === i ? 'step' : undefined}
                  >{i + 1}. {s}</button>
                </span>
              ))}
            </nav>
          </div>
        </header>
        <main>
          {state.step === 0 && <Setup config={config} state={state} set={set} blueprint={blueprint} bank={bank} passages={passages} poolSize={pool.length} onBuild={build} onOpenFile={openFile} />}
          {state.step === 1 && <Review state={state} set={set} pool={pool.length ? pool : bank} shares={shares} passages={passages} onEdit={setEditing} onNext={() => { set({ step: 2 }); window.scrollTo(0, 0); }} onBack={() => set({ step: 0 })} />}
          {state.step === 2 && <Finish config={config} state={state} set={set} assessment={assessment} onPrint={(m) => { setPrintMode(m); setPrintTick((t) => t + 1); }} onBack={() => set({ step: 1 })} />}
        </main>
        <Footer config={config} />
      </div>
      {editing != null && (
        <Editor
          item={state.items[editing]}
          onClose={() => setEditing(null)}
          onSave={(it) => { const next = [...state.items]; next[editing] = it; set({ items: next }); setEditing(null); }}
        />
      )}
      {state.items.length > 0 && <PrintDoc assessment={assessment} mode={printMode} />}
    </>
  );
}
