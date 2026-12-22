// Checks every question and passage file against docs/ITEM-FORMAT.md.
// Usage: node scripts/check-items.mjs            (all files)
//        node scripts/check-items.mjs math-4     (one file)
// Exit 0 when clean, 1 when anything fails.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onGrid, slotCount } from '../src/lib/graph.js';
import { checkToken, tokensIn } from '../src/lib/pictures.js';
import { ALL_GRADES, isYoung } from '../src/lib/grades.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
const TYPES = new Set(['multiple-choice', 'multi-select', 'numeric', 'matching-table', 'short-text', 'ebsr', 'hot-text', 'full-write', 'drag-drop', 'graphing']);
const GRAPH_KINDS = new Set(['points', 'line', 'bars', 'lineplot', 'numberline']);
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

function checkAxis(w, name, a) {
  if (!a || typeof a.min !== 'number' || typeof a.max !== 'number' || !(a.step > 0) || a.max <= a.min) { bad(w, `axis ${name} needs numbers min < max and step > 0`); return false; }
  const n = (a.max - a.min) / a.step;
  if (Math.abs(n - Math.round(n)) > 1e-6) bad(w, `axis ${name}: (max - min) is not a whole number of steps`);
  if (n > 40) bad(w, `axis ${name} has ${Math.round(n)} steps; keep it to 40 or fewer so it fits a phone`);
  return true;
}

function checkGraph(w, it) {
  const g = it.graph;
  if (!g || !GRAPH_KINDS.has(g.kind)) return bad(w, 'graph.kind must be points, line, bars, lineplot or numberline');
  const a = it.answer;
  const okNum = (v) => typeof v === 'number' && Number.isFinite(v);
  switch (g.kind) {
    case 'points': case 'line': {
      const ax = checkAxis(w, 'x', g.x), ay = checkAxis(w, 'y', g.y);
      if (!Array.isArray(a) || !a.length || a.some((p) => !Array.isArray(p) || p.length !== 2 || !okNum(p[0]) || !okNum(p[1]))) return bad(w, 'answer must be a list of [x, y] points');
      if (g.kind === 'line' && (a.length !== 2 || (a[0][0] === a[1][0] && a[0][1] === a[1][1]))) bad(w, 'a line answer is two different points');
      if (ax && ay) for (const p of a) if (!onGrid(p[0], g.x) || !onGrid(p[1], g.y)) bad(w, `point (${p}) is not on the grid`);
      if (new Set(a.map(String)).size !== a.length) bad(w, 'the same point is listed twice');
      if (g.maxPoints && a.length > g.maxPoints) bad(w, 'answer has more points than maxPoints');
      break;
    }
    case 'numberline': {
      const ax = checkAxis(w, 'x', g.x);
      if (!Array.isArray(a) || !a.length || a.some((v) => !okNum(v))) return bad(w, 'answer must be a list of numbers');
      if (ax) for (const v of a) if (!onGrid(v, g.x)) bad(w, `${v} is not a mark on the number line`);
      if (g.x?.labels != null && g.x.labels !== 'whole') bad(w, "x.labels can only be 'whole'");
      break;
    }
    case 'bars': {
      const ay = checkAxis(w, 'y', g.y);
      if (!Array.isArray(g.categories) || g.categories.length < 2) return bad(w, 'a bar graph needs at least 2 categories');
      if (new Set(g.categories).size !== g.categories.length) bad(w, 'two bars have the same label');
      if (!Array.isArray(a) || a.length !== g.categories.length || a.some((v) => !okNum(v))) return bad(w, 'answer must give one height per bar');
      if (ay) for (const v of a) if (!onGrid(v, g.y) && !g.tolerance) bad(w, `bar height ${v} is not on the scale`);
      break;
    }
    case 'lineplot': {
      if (!Array.isArray(g.ticks) || g.ticks.length < 2) return bad(w, 'a line plot needs at least 2 ticks');
      if (!Array.isArray(a) || a.length !== g.ticks.length || a.some((v) => !Number.isInteger(v) || v < 0)) return bad(w, 'answer must give a whole-number count per tick');
      if (!a.some((v) => v > 0)) bad(w, 'a line plot answer needs at least one X');
      if (g.maxCount && Math.max(...a) > g.maxCount) bad(w, 'a count is above maxCount');
      break;
    }
  }
  if (g.tolerance != null && !(g.tolerance >= 0)) bad(w, 'graph.tolerance must be 0 or more');
}

function checkDrag(w, it) {
  const tiles = it.tiles || [];
  const tids = tiles.map((t) => t.id);
  if (tiles.length < 3) bad(w, 'needs at least 3 tiles');
  if (new Set(tids).size !== tids.length) bad(w, 'duplicate tile ids');
  if (tiles.some((t) => !String(t.text || '').trim())) bad(w, 'empty tile text');
  if (it.mode === 'sort') {
    const bids = (it.bins || []).map((b) => b.id);
    if (bids.length < 2) bad(w, 'sort needs at least 2 bins');
    if ((it.bins || []).some((b) => !String(b.label || '').trim())) bad(w, 'every bin needs a label');
    for (const t of tids) if (!bids.includes(it.answer?.[t])) bad(w, `tile ${t} has no valid bin in the answer`);
    if (new Set(Object.values(it.answer || {})).size < 2) bad(w, 'the answer puts every tile in one bin');
    if (new Set(tiles.map((t) => t.text.trim().toLowerCase())).size !== tiles.length) bad(w, 'two tiles have the same text');
  } else if (it.mode === 'order') {
    const a = it.answer;
    if (!Array.isArray(a) || a.length < 2) return bad(w, 'order answer must list at least 2 tile ids');
    for (const x of a) if (!tids.includes(x)) bad(w, `answer ${x} is not a tile`);
    if (new Set(a).size !== a.length) bad(w, 'a tile is used twice in the answer');
    if (slotCount(it) !== a.length) bad(w, 'slots must equal the answer length');
    if (tids.filter((x) => a.includes(x)).join() === a.join()) bad(w, 'the tiles start in the answer order; list them in a different order');
    for (const seq of it.alsoAccept || []) {
      if (!Array.isArray(seq) || seq.length !== a.length || seq.some((x) => !tids.includes(x)) || new Set(seq).size !== seq.length) bad(w, 'alsoAccept entries must be orders of the same length using each tile once');
    }
    if (it.layout && !['list', 'row'].includes(it.layout)) bad(w, 'layout must be list or row');
  } else bad(w, 'mode must be sort or order');
}

const passageIds = new Set();
const listeningIds = new Set();
const perPassage = new Map();
const pdir = join(root, 'content/passages');
if (existsSync(pdir)) {
  for (const f of readdirSync(pdir).filter((f) => f.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(pdir, f), 'utf8'));
    for (const p of data.passages || []) {
      const w = `passages/${f} ${p.id}`;
      if (!p.id || !p.title || !Array.isArray(p.paragraphs) || !p.paragraphs.length) bad(w, 'needs id, title and paragraphs');
      if (!['literary', 'informational', 'listening'].includes(p.kind)) bad(w, 'kind must be literary, informational or listening');
      if (passageIds.has(p.id)) bad(w, 'duplicate passage id');
      if (/—/.test(JSON.stringify(p))) bad(w, 'contains an em dash');
      if (p.kind === 'listening') {
        listeningIds.add(p.id);
        const words = (p.paragraphs || []).join(' ').split(/\s+/).length;
        if (words < 120 || words > 700) bad(w, `a listening script should be 120 to 700 words (this one is ${words})`);
        if ((p.paragraphs || []).some((x) => /\$|\|/.test(x))) bad(w, 'a listening script is read aloud; leave out math markup and tables');
      }
      passageIds.add(p.id);
    }
  }
}

// Every piece of text a student sees in a question, for the picture check.
function textsOf(it) {
  const out = [it.stem];
  for (const c of it.choices || []) out.push(c.text);
  for (const r of it.rows || []) out.push(r.text);
  for (const t of it.tiles || []) out.push(t.text);
  for (const b of it.bins || []) out.push(b.label);
  for (const x of it.selectable || []) out.push(x.text);
  for (const p of it.parts || []) { out.push(p.stem); for (const c of p.choices || []) out.push(c.text); }
  return out;
}

const idir = join(root, 'content/items');
for (const f of readdirSync(idir).filter((f) => f.endsWith('.json'))) {
  if (only && f !== `${only}.json`) continue;
  let data;
  try { data = JSON.parse(readFileSync(join(idir, f), 'utf8')); } catch (e) { bad(f, `not valid JSON: ${e.message}`); continue; }
  if (!ALL_GRADES.includes(data.grade) || f !== `${data.subject}-${data.grade}.json`) { bad(f, `grade must be one of ${ALL_GRADES.join(', ')} ("K" for kindergarten) and match the file name`); continue; }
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
    if (it.type === 'full-write' && isYoung(it.grade)) bad(w, 'kindergarten to grade 2 use short answers, not full writes');
    for (const text of textsOf(it)) for (const tok of tokensIn(text)) {
      const msg = checkToken(tok.name, tok.arg);
      if (msg) bad(w, msg);
    }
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
    if (it.passage) perPassage.set(it.passage, (perPassage.get(it.passage) || 0) + 1);
    if (listeningIds.has(it.passage) && it.claim !== 'e-c3') bad(w, 'questions on a listening script belong to claim e-c3');
    if (it.claim === 'e-c3' && !listeningIds.has(it.passage)) bad(w, 'a listening question needs a listening script as its passage');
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
      case 'drag-drop': checkDrag(w, it); break;
      case 'graphing': checkGraph(w, it); break;
    }
  }
}

if (!only) for (const id of listeningIds) {
  const n = perPassage.get(id) || 0;
  if (n < 3) bad(`listening ${id}`, `has ${n} questions; a listening set needs at least 3`);
}

if (errors.length) {
  for (const e of errors) console.log('FAIL ' + e);
  console.log(`${count} questions checked, ${errors.length} problem(s).`);
  process.exit(1);
}
console.log(`${count} questions checked, ${passageIds.size} passages, all clean.`);
