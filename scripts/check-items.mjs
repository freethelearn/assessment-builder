// Checks every question and passage file against docs/ITEM-FORMAT.md.
// Usage: node scripts/check-items.mjs            (all files)
//        node scripts/check-items.mjs math-4     (one file)
// Exit 0 when clean, 1 when anything fails.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
const TYPES = new Set(['multiple-choice', 'multi-select', 'numeric', 'matching-table', 'short-text', 'ebsr', 'hot-text', 'full-write']);
const errors = [];
const ids = new Map();
let count = 0;

function bad(where, msg) { errors.push(`${where}: ${msg}`); }

function checkChoices(where, choices, answer, multi) {
  if (!Array.isArray(choices) || choices.length < 3) return bad(where, 'needs at least 3 choices');
  const cids = choices.map((c) => c.id);
  if (new Set(cids).size !== cids.length) bad(where, 'duplicate choice ids');
  const texts = choices.map((c) => String(c.text || '').trim().toLowerCase());
  if (texts.some((t) => !t)) bad(where, 'empty choice text');
  if (new Set(texts).size !== texts.length) bad(where, 'two choices have the same text');
  if (multi) {
    if (!Array.isArray(answer) || answer.length < 2) return bad(where, 'multi-select answer must list two or more ids');
    if (answer.length >= choices.length) bad(where, 'every choice is correct');
    for (const a of answer) if (!cids.includes(a)) bad(where, `answer ${a} is not a choice`);
  } else {
    const list = Array.isArray(answer) ? answer : [answer];
    if (list.length !== 1 && !Array.isArray(answer)) bad(where, 'needs exactly one answer');
    for (const a of list) if (!cids.includes(a)) bad(where, `answer ${a} is not a choice`);
  }
}

const passageIds = new Set();
const pdir = join(root, 'content/passages');
if (existsSync(pdir)) {
  for (const f of readdirSync(pdir).filter((f) => f.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(pdir, f), 'utf8'));
    for (const p of data.passages || []) {
      const w = `passages/${f} ${p.id}`;
      if (!p.id || !p.title || !Array.isArray(p.paragraphs) || !p.paragraphs.length) bad(w, 'needs id, title and paragraphs');
      if (!['literary', 'informational'].includes(p.kind)) bad(w, 'kind must be literary or informational');
      if (passageIds.has(p.id)) bad(w, 'duplicate passage id');
      passageIds.add(p.id);
    }
  }
}

const idir = join(root, 'content/items');
for (const f of readdirSync(idir).filter((f) => f.endsWith('.json'))) {
  if (only && f !== `${only}.json`) continue;
  let data;
  try { data = JSON.parse(readFileSync(join(idir, f), 'utf8')); } catch (e) { bad(f, `not valid JSON: ${e.message}`); continue; }
  const bp = JSON.parse(readFileSync(join(root, 'content/blueprints', `${data.subject}-${data.grade}.json`), 'utf8'));
  const targets = new Map();
  // A target's allowed depth-of-knowledge levels come from its "doks" text,
  // e.g. "Level 1: Recall and Reproduction; Level 2: Skills and Concepts".
  // An empty "doks" means the blueprint gives no range, and any level passes.
  const levels = (d) => [...String(d || '').matchAll(/Level (\d)/g)].map((m) => Number(m[1]));
  for (const c of bp.claims) for (const t of c.targets) targets.set(t.code, { claim: c.claim, standards: new Set(t.standards.map((s) => s.code)), doks: levels(t.doks) });
  for (const it of data.items || []) {
    count++;
    const w = `${f} ${it.id || '(no id)'}`;
    if (!it.id || !/^[a-z0-9-]+$/.test(it.id)) bad(w, 'id must be lowercase letters, digits and dashes');
    if (ids.has(it.id)) bad(w, `duplicate id (also in ${ids.get(it.id)})`);
    ids.set(it.id, f);
    if (it.subject !== data.subject || it.grade !== data.grade) bad(w, 'subject or grade does not match the file');
    const t = targets.get(it.target);
    if (!t) bad(w, `unknown target ${it.target}`);
    else {
      if (t.claim !== it.claim) bad(w, `target ${it.target} belongs to ${t.claim}, not ${it.claim}`);
      if (!Array.isArray(it.standards) || !it.standards.length) bad(w, 'needs at least one standard');
      else if (t.standards.size) for (const s of it.standards) if (!t.standards.has(s)) bad(w, `standard ${s} is not listed under ${it.target}`);
    }
    if (![1, 2, 3, 4].includes(it.dok)) bad(w, 'dok must be 1, 2, 3 or 4');
    else if (it.dok === 4 && it.type !== 'full-write') bad(w, 'only a full write can be dok 4');
    else if (t && t.doks.length && !t.doks.includes(it.dok)) bad(w, `dok ${it.dok} is outside ${it.target}, which allows ${t.doks.join(', ')}`);
    if (!TYPES.has(it.type)) { bad(w, `unknown type ${it.type}`); continue; }
    if (!it.stem || String(it.stem).trim().length < 8) bad(w, 'stem is missing or too short');
    if (/—/.test(JSON.stringify(it))) bad(w, 'contains an em dash');
    if (it.passage && !passageIds.has(it.passage)) bad(w, `passage ${it.passage} not found`);
    switch (it.type) {
      case 'multiple-choice': checkChoices(w, it.choices, it.answer, false); break;
      case 'multi-select': checkChoices(w, it.choices, it.answer, true); break;
      case 'numeric':
        if (!Array.isArray(it.answer) || !it.answer.length || it.answer.some((a) => typeof a !== 'string' || !a.trim())) bad(w, 'numeric answer must be a list of strings');
        break;
      case 'matching-table': {
        if (!Array.isArray(it.rows) || it.rows.length < 2) bad(w, 'needs at least 2 rows');
        if (!Array.isArray(it.columns) || it.columns.length < 2) bad(w, 'needs at least 2 columns');
        for (const r of it.rows || []) if (!it.columns?.includes(it.answer?.[r.id])) bad(w, `row ${r.id} has no valid answer`);
        break;
      }
      case 'hot-text': {
        const sids = (it.selectable || []).map((s) => s.id);
        if (sids.length < 3) bad(w, 'needs at least 3 selectable sentences');
        if (!Array.isArray(it.answer) || !it.answer.length) bad(w, 'answer must list the correct sentence ids');
        for (const a of it.answer || []) if (!sids.includes(a)) bad(w, `answer ${a} is not a selectable sentence`);
        break;
      }
      case 'ebsr':
        if (!Array.isArray(it.parts) || it.parts.length !== 2) { bad(w, 'ebsr needs exactly two parts'); break; }
        it.parts.forEach((p, i) => {
          if (!p.stem) bad(w, `part ${i + 1} has no stem`);
          checkChoices(`${w} part ${i + 1}`, p.choices, p.answer, Array.isArray(p.answer));
        });
        break;
      case 'short-text': case 'full-write':
        if (!it.rubric || String(it.rubric).length < 20) bad(w, 'needs a rubric');
        break;
    }
  }
}

if (errors.length) {
  for (const e of errors) console.log('FAIL ' + e);
  console.log(`${count} questions checked, ${errors.length} problem(s).`);
  process.exit(1);
}
console.log(`${count} questions checked, ${passageIds.size} passages, all clean.`);
