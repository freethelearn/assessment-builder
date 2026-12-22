// Step 3: name it, then take it away. Nothing is kept here.
import { useEffect, useState } from 'react';
import { SUBJECT_NAME, rootUrl } from '../lib/content.js';
import { gradeLabel } from '../lib/grades.js';
import { encodeAssessment, studentCopy, download, slug } from '../lib/share.js';

function Action({ title, hint, children }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
      <div>
        <div className="font-display text-lg font-bold">{title}</div>
        <p className="text-sm text-ink/60">{hint}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function Finish({ config, state, set, assessment, onPrint, onBack }) {
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let live = true;
    encodeAssessment(studentCopy(assessment)).then((code) => live && setLink(`${rootUrl()}take/#${code}`));
    return () => { live = false; };
  }, [assessment]);

  const field = 'w-full rounded-lg border-2 border-ink/15 bg-white px-3 py-2 focus:border-ink focus:outline-none';
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <div>
        <button type="button" className="text-sm font-semibold text-ink/60 hover:text-ink" onClick={onBack}>← Back to the questions</button>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">Your assessment is ready</h1>
        <p className="text-ink/70">{assessment.items.length} questions, {gradeLabel(state.grade).toLowerCase()} {SUBJECT_NAME[state.subject].toLowerCase()}.</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
        <label className="block">
          <span className="text-sm font-semibold">Title</span>
          <input className={`${field} mt-1 font-display text-lg font-bold`} value={state.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Directions for students</span>
          <textarea className={`${field} mt-1`} rows={2} value={state.instructions} onChange={(e) => set({ instructions: e.target.value })} />
        </label>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-ink" checked={state.showScore} onChange={() => set({ showScore: !state.showScore })} />
          <span className="text-sm">On screen, show students their score when they finish</span>
        </label>
      </div>

      <div className="rounded-2xl bg-brand/30 p-4 text-sm">
        <strong>Nothing is saved on this site.</strong> Download the assessment file if you want to open it again later. The student link carries the whole assessment inside it, so it works without any account or storage.
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Action title="Student copy" hint="Print it, or choose Save as PDF in the print window.">
          <button type="button" className="btn-primary btn-small" onClick={() => onPrint('paper')}>Print or save PDF</button>
        </Action>
        <Action title="Answer key" hint="Answers, scoring guides and the standard for each question.">
          <button type="button" className="btn-primary btn-small" onClick={() => onPrint('key')}>Print or save PDF</button>
        </Action>
        <Action title="Student view" hint="Students take it on screen and see a practice score. Nothing they type is stored or sent.">
          <a className="btn-brand btn-small" href={link || undefined} target="_blank" rel="noreferrer" aria-disabled={!link}>Open student view</a>
          <button type="button" className="btn-quiet btn-small" disabled={!link} onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? 'Copied' : 'Copy link'}</button>
        </Action>
        <Action title="Assessment file" hint="Keep this file to open, change or share the assessment later.">
          <button type="button" className="btn-quiet btn-small" onClick={() => download(`${slug(state.title)}.json`, JSON.stringify({ freeTheLearnAssessment: 1, ...assessment }, null, 1))}>Download file</button>
        </Action>
      </div>

      {config.collectResponsesUrl ? null : (
        <p className="text-sm text-ink/60">Want answers collected for teachers? This builder is open source. A school or district can host its own copy and connect the student view to its own storage. See the hosting guide that comes with the code.</p>
      )}
    </div>
  );
}
