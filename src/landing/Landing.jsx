import { useEffect, useState } from 'react';
import { loadConfig, loadItems, loadBlueprint, DEFAULT_CONFIG, rootUrl } from '../lib/content.js';
import { buildAssessment, typeShares } from '../lib/plan.js';
import { encodeAssessment, studentCopy } from '../lib/share.js';
import { OpenSourceBanner, Logo, Footer } from '../components/Chrome.jsx';
import Question from '../components/Question.jsx';
import { TYPES } from '../lib/types.js';

// A short sample, built in the browser from the bank, so the student view
// can be tried without making anything first.
async function sampleLink() {
  const [items, bp] = await Promise.all([loadItems('math', 4), loadBlueprint('math', 4)]);
  const pool = items.length ? items : await loadItems('math', 3);
  if (!pool.length) return null;
  const { items: chosen } = buildAssessment({ pool, n: 6, shares: typeShares(bp || {}), seed: 7, subject: 'math' });
  const a = { title: 'Sample: Grade 4 Math', subject: 'math', grade: chosen[0].grade, instructions: 'This is a short sample. Try each kind of question.', showScore: true, passages: [], items: chosen };
  return `${rootUrl()}take/#${await encodeAssessment(studentCopy(a))}`;
}

const STEPS = [
  ['Choose', 'Pick a grade, ELA or math, and the standards or passages your unit covers.'],
  ['Review', 'The builder picks a CAASPP-style mix of question types. Swap, edit, reorder or write your own.'],
  ['Take it away', 'Print a student copy and an answer key, save it as a PDF, or send students a link to take it on screen.'],
];

const FAQ = [
  ['Is it free?', 'Yes. The builder, the student view and every question are free to use, copy and change. The code is MIT licensed and the questions and passages are CC BY 4.0.'],
  ['Where do the questions come from?', 'They were written for this project, grade by grade, aligned to the Common Core State Standards and to the question types and claims on the CAASPP Smarter Balanced tests. Nothing is copied from the state test or from a publisher. You can edit any question before you use it.'],
  ['Do you store our assessments or student answers?', 'No. There are no accounts and no database. An assessment lives in the file you download and in the student link itself. Student answers stay in the student\'s browser tab and are gone when it closes.'],
  ['How do students take it?', 'On paper from the printed copy, or on screen from the student link. The on-screen view looks and works like the CAASPP test: one question at a time, passages beside their questions, flags for review, and a practice score at the end.'],
  ['Can our district run its own copy?', 'Yes, and that is the point. It is a plain website with no server or database, so any static host works, including free ones. Your district can add its logo and colors, choose grades, edit or add questions, and connect the student view to its own storage to collect answers.'],
  ['Which grades?', 'Kindergarten to grade 8 and grade 11, in ELA and math. Grades 3 to 8 and 11 follow the CAASPP blueprints. CAASPP does not test kindergarten to grade 2, so those grades follow the grade 3 structure moved down, with pictures, read-aloud and larger type for young children. They are not a state test.'],
];

export default function Landing() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [sample, setSample] = useState(null);
  const [preview, setPreview] = useState([]);
  useEffect(() => {
    loadConfig().then(setConfig);
    sampleLink().then(setSample).catch(() => {});
    loadItems('math', 4).then((its) => setPreview(its.filter((x) => x.type === 'matching-table').slice(0, 1)));
  }, []);
  const repo = config.repoUrl;

  return (
    <div className="min-h-screen">
      <OpenSourceBanner config={config} hostingHref="#open-source" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo config={config} href="./" />
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <a href="#open-source" className="hidden rounded-lg px-3 py-2 hover:bg-ink/5 sm:block">Host it yourself</a>
          <a href="build/" className="btn-primary btn-small">Open the builder</a>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="chip bg-brand text-ink">Grades K to 8 and 11 · ELA and math · Free</p>
          <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">Common assessments that look like CAASPP.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink/75">Build a unit assessment in a few minutes, with the question types, claims and depth students meet on the state test. Print it, or let students take it on screen. Free and open source, so your district can run its own copy.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="build/" className="btn-primary">Try the builder →</a>
            <a href={sample || undefined} className="btn-quiet" target="_blank" rel="noreferrer" aria-disabled={!sample}>See the student view</a>
          </div>
          <p className="mt-4 text-sm text-ink/60">No account. This site does not save a copy of your assessment; download the file to reopen it later.</p>
        </div>
        <div className="rounded-3xl border border-ink/10 bg-white p-6 shadow-xl">
          {preview[0] && <div className="mb-3 flex gap-2"><span className="chip bg-brand/40 text-ink">{TYPES[preview[0].type]?.short}</span>{(preview[0].standards || []).slice(0, 1).map((s) => <span key={s} className="chip">{s}</span>)}<span className="chip">DOK {preview[0].dok}</span></div>}
          {preview[0] ? <Question item={preview[0]} number={1} mode="take" value={undefined} onChange={() => {}} /> : <div className="h-48 animate-pulse rounded-xl bg-ink/5" />}
        </div>
      </section>

      <section className="border-y border-ink/10 bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-3xl font-extrabold">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="rounded-2xl bg-paper p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand font-display font-bold">{i + 1}</span>
                <h3 className="mt-3 font-display text-xl font-bold">{t}</h3>
                <p className="mt-1 text-ink/70">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="open-source" className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-extrabold">Run it at your school or district</h2>
            <p className="mt-3 text-ink/75">The whole thing, the builder and the student testing screen, is one small website with no server and no database. {repo ? 'Download the code, put it on any web host, and it is yours.' : 'Once the code is released, a district downloads it, puts it on any web host, and it is theirs.'}</p>
            <ul className="mt-5 space-y-3">
              {[
                ['Your look', 'Your district name, logo and colors from one settings file.'],
                ['Your questions', 'The question bank is plain files. Edit ours, add your own, or remove what you do not use.'],
                ['Your data', 'Connect the student view to storage your district already controls, such as a Google Sheet, to collect answers. Students\' answers never pass through us.'],
                ['Your hosting', 'Netlify, Cloudflare Pages, GitHub Pages or your own web server. The free tiers are enough.'],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3"><span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-brand ring-2 ring-ink" /><span><strong>{t}.</strong> {d}</span></li>
              ))}
            </ul>
            {repo ? <a href={repo} className="btn-primary mt-6">Get the code</a> : <p className="mt-6 text-sm text-ink/60">Release status: the code is not public yet. The plan is MIT for the code and CC BY 4.0 for the original questions and passages.</p>}
          </div>
          <div className="rounded-3xl bg-ink p-6 font-mono text-sm leading-7 text-paper">
            <div className="text-brand"># what you download</div>
            <div>site.config.json <span className="text-paper/50"># name, logo, colors, grades</span></div>
            <div>content/items/ <span className="text-paper/50"># the questions, one file per grade</span></div>
            <div>content/passages/ <span className="text-paper/50"># reading passages</span></div>
            <div>content/blueprints/ <span className="text-paper/50"># CAASPP claims and targets</span></div>
            <div>build/ <span className="text-paper/50"># the builder</span></div>
            <div>take/ <span className="text-paper/50"># the student testing screen</span></div>
            <div className="mt-3 text-brand"># put the folder on any web host. done.</div>
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 bg-white py-16">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="font-display text-3xl font-extrabold">Questions</h2>
          <div className="mt-6 divide-y divide-ink/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{q}<span className="text-ink/40 group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-ink/75">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer config={config} />
    </div>
  );
}
