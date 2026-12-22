import Question, { Passage } from '../components/Question.jsx';
import { ListenPaper } from '../components/Listen.jsx';
import { SUBJECT_NAME } from '../lib/content.js';
import { TYPES } from '../lib/types.js';
import { gradeLabel, isYoung, YOUNG_DIRECTIONS, YOUNG_PAPER_DIRECTIONS } from '../lib/grades.js';

export default function PrintDoc({ assessment, mode }) {
  const seen = new Set();
  return (
    <div className={`print-doc${isYoung(assessment.grade) ? ' print-young' : ''}`}>
      <div className="mb-6 border-b-2 border-ink pb-3">
        <div className="text-xs uppercase tracking-wider">{gradeLabel(assessment.grade)} · {SUBJECT_NAME[assessment.subject]}{mode === 'key' ? ' · Answer key' : ''}</div>
        <h1 className="font-display text-2xl font-bold">{assessment.title}</h1>
        {mode === 'paper' ? (
          <div className="mt-4 flex gap-8 text-sm"><span>Name ______________________________</span><span>Date ______________</span></div>
        ) : null}
        {assessment.instructions && mode === 'paper' && <p className="mt-3 text-sm">{assessment.instructions === YOUNG_DIRECTIONS ? YOUNG_PAPER_DIRECTIONS : assessment.instructions}</p>}
      </div>
      {assessment.items.map((it, i) => {
        const p = it.passage && !seen.has(it.passage) ? assessment.passages.find((x) => x.id === it.passage) : null;
        if (p) seen.add(p.id);
        return (
          <div key={it.id + i}>
            {p && p.kind === 'listening' && <ListenPaper passage={p} mode={mode} />}
            {p && p.kind !== 'listening' && mode === 'paper' && <Passage passage={p} />}
            {p && p.kind !== 'listening' && mode === 'key' && <p className="mb-3 mt-6 font-semibold">Questions {i + 1} on: {p.title}</p>}
            <div className="question">
              {mode === 'key' && <div className="mb-1 text-xs text-ink/70">{TYPES[it.type]?.short} · {(it.standards || []).join(', ')} · DOK {it.dok}</div>}
              <Question item={it} number={i + 1} mode={mode} />
            </div>
          </div>
        );
      })}
      <p className="mt-8 text-[9pt] text-ink/60">Made with Free the Learn Assessment Builder, free and open source. Questions CC BY 4.0.</p>
    </div>
  );
}
