// The student screen. The assessment comes from the link; answers live only
// in this tab and disappear when it closes.
import { useEffect, useMemo, useState } from 'react';
import { loadConfig, DEFAULT_CONFIG, SUBJECT_NAME } from '../lib/content.js';
import { decodeAssessment } from '../lib/share.js';
import { scoreItem, isAnswered } from '../lib/score.js';
import Question, { Passage } from '../components/Question.jsx';
import Listen, { ReadAloud } from '../components/Listen.jsx';
import { gradeLabel, isYoung } from '../lib/grades.js';
import { describe } from '../components/Graph.jsx';
import { OpenSourceBanner, Logo } from '../components/Chrome.jsx';
import { TYPES } from '../lib/types.js';

function Results({ a, responses, onReview }) {
  const rows = a.items.map((it, i) => ({ it, i, s: scoreItem(it, responses[i]) }));
  const auto = rows.filter((r) => r.s.auto);
  const points = auto.reduce((s, r) => s + r.s.points, 0);
  const max = auto.reduce((s, r) => s + r.s.max, 0);
  const teacher = rows.filter((r) => !r.s.auto);
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-display text-3xl font-extrabold">You finished</h1>
      {a.showScore ? (
        <>
          <p className="mt-2 text-lg">You scored <strong>{points} out of {max}</strong> points on the questions the computer can check.</p>
          {teacher.length > 0 && <p className="mt-1 text-ink/70">{teacher.length} written {teacher.length === 1 ? 'answer needs' : 'answers need'} a teacher to score.</p>}
          <ol className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {rows.map(({ i, s }) => (
              <li key={i}>
                <button type="button" onClick={() => onReview(i)} className={`h-12 w-full rounded-xl font-display font-bold ${!s.auto ? 'bg-ink/10' : s.correct ? 'bg-emerald-200' : s.points ? 'bg-amber-200' : 'bg-red-200'}`} aria-label={`Question ${i + 1}: ${!s.auto ? 'teacher scored' : s.correct ? 'correct' : s.points ? 'partly correct' : 'not correct'}`}>{i + 1}</button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="mt-2 text-lg">Your teacher will go over this assessment with you.</p>
      )}
      <div className="mt-8 rounded-2xl bg-white p-5 text-sm shadow-sm">
        <strong>Your answers were not saved or sent.</strong> This is a practice view. If your teacher asked for your answers, follow their directions, for example by taking a screenshot of this page.
      </div>
    </div>
  );
}

export default function Take() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [a, setA] = useState(undefined);
  const [i, setI] = useState(0);
  const [responses, setResponses] = useState({});
  const [flags, setFlags] = useState({});
  const [done, setDone] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => { loadConfig().then(setConfig); }, []);
  useEffect(() => {
    decodeAssessment(window.location.hash).then(setA).catch(() => setA(null));
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [i]);

  const answered = useMemo(() => (a ? a.items.filter((it, k) => isAnswered(it, responses[k])).length : 0), [a, responses]);

  if (a === undefined) return <p className="p-10 text-center text-ink/60">Opening the assessment…</p>;
  if (!a) {
    return (
      <div className="min-h-screen">
        <OpenSourceBanner config={config} variant="student" />
        <div className="mx-auto max-w-xl px-5 py-20 text-center">
          <h1 className="font-display text-3xl font-bold">This link does not have an assessment in it</h1>
          <p className="mt-3 text-ink/70">Ask your teacher for the full link. It is long, because the whole assessment travels inside it.</p>
        </div>
      </div>
    );
  }

  const item = a.items[i];
  const young = isYoung(a.grade);
  const passage = item?.passage ? a.passages.find((p) => p.id === item.passage) : null;

  if (done && !reviewing) {
    return (
      <div className="min-h-screen">
        <OpenSourceBanner config={config} variant="student" />
        <Results a={a} responses={responses} onReview={(k) => { setI(k); setReviewing(true); }} />
      </div>
    );
  }

  const reviewScore = reviewing && a.showScore ? scoreItem(item, responses[i]) : null;

  return (
    <div className={`min-h-screen pb-28${young ? ' young-view' : ''}`}>
      <OpenSourceBanner config={config} variant="student" />
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-ink/50">{gradeLabel(a.grade)} · {SUBJECT_NAME[a.subject]}</div>
            <h1 className="font-display text-xl font-bold">{a.title}</h1>
          </div>
          <div className="text-sm text-ink/60">{answered} of {a.items.length} answered</div>
        </div>
        <nav aria-label="Questions" className="mx-auto flex max-w-6xl flex-wrap gap-1.5 px-5 pb-3">
          {a.items.map((it, k) => {
            const on = k === i;
            const ok = isAnswered(it, responses[k]);
            return (
              <button key={k} type="button" onClick={() => setI(k)} aria-current={on ? 'step' : undefined} aria-label={`Question ${k + 1}${ok ? ', answered' : ''}${flags[k] ? ', flagged' : ''}`}
                className={`relative h-9 w-9 rounded-lg text-sm font-bold ${on ? 'bg-ink text-paper' : ok ? 'bg-brand/60' : 'border-2 border-ink/15 bg-white'}`}>
                {k + 1}
                {flags[k] && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500" />}
              </button>
            );
          })}
        </nav>
      </header>

      {i === 0 && a.instructions && !reviewing && (
        <div className="mx-auto mt-4 max-w-6xl px-5"><div className={`rounded-xl bg-brand/25 px-4 py-3 ${young ? 'text-lg' : 'text-sm'}`}>{young && <ReadAloud parts={[a.instructions]} what="directions" />}<div>{a.instructions}</div></div></div>
      )}

      <main className={`mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-5 ${passage ? 'lg:grid-cols-2' : ''}`}>
        {passage && (
          <div className="max-h-[75vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-4">
            {passage.kind === 'listening' ? <Listen key={passage.id} passage={passage} /> : (
              <>
                {young && <ReadAloud key={`read-${passage.id}`} parts={[passage.title, ...passage.paragraphs]} what="passage" />}
                <Passage passage={passage} compact young={young} />
              </>
            )}
          </div>
        )}
        <div className={`rounded-2xl bg-white p-6 shadow-sm ${passage ? '' : 'mx-auto w-full max-w-3xl'}`}>
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-semibold text-ink/60">Question {i + 1} of {a.items.length} · {TYPES[item.type]?.short}</span>
            {!reviewing && (
              <button type="button" className={`rounded-lg px-3 py-1 font-semibold ${flags[i] ? 'bg-red-100 text-red-800' : 'hover:bg-ink/5'}`} onClick={() => setFlags({ ...flags, [i]: !flags[i] })} aria-pressed={!!flags[i]}>⚑ {flags[i] ? 'Flagged' : 'Flag for review'}</button>
            )}
          </div>
          {reviewing ? (
            <>
              {reviewScore && <div className={`mb-3 rounded-lg px-3 py-2 text-sm font-semibold ${!reviewScore.auto ? 'bg-ink/5' : reviewScore.correct ? 'bg-emerald-100' : 'bg-red-100'}`}>{!reviewScore.auto ? 'Your teacher scores this one.' : reviewScore.correct ? 'Correct' : 'Not quite. The correct answer is marked.'}</div>}
              <Question item={item} number={i + 1} mode={reviewScore?.auto ? 'key' : 'take'} value={responses[i]} young={young} />
              {item.type === 'numeric' && <p className="mt-2 text-sm">Your answer: {responses[i] || '(blank)'}</p>}
              {item.type === 'graphing' && <p className="mt-2 text-sm">Your graph: {describe(item, responses[i])}</p>}
            </>
          ) : (
            <Question item={item} number={i + 1} mode="take" value={responses[i]} onChange={(v) => setResponses({ ...responses, [i]: v })} young={young} />
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-ink/10 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <button type="button" className="btn-quiet" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
          {reviewing ? (
            <button type="button" className="btn-primary" onClick={() => setReviewing(false)}>Back to results</button>
          ) : i < a.items.length - 1 ? (
            <button type="button" className="btn-primary" onClick={() => setI(i + 1)}>Next →</button>
          ) : (
            <button
              type="button"
              className="btn-brand"
              onClick={() => {
                const left = a.items.length - answered;
                if (left && !window.confirm(`You have ${left} unanswered question${left === 1 ? '' : 's'}. Finish anyway?`)) return;
                setDone(true);
              }}
            >Finish</button>
          )}
        </div>
      </div>
    </div>
  );
}

export { Logo };
