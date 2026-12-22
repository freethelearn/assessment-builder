// Lists every standard the builder offers, kindergarten to grade 8 and grade
// 11, with the number of questions in the bank for each.
//
// Math: the standards a teacher can pick in step 1 (the Concepts and
// Procedures targets in content/blueprints/math-<grade>.json). The count is
// the number of Concepts and Procedures questions for that standard, the same
// number the builder shows next to it. "all" adds the problem solving,
// reasoning and modeling questions that also use it.
//
// ELA: the reading (RL, RI) and language (L) standards listed in
// content/blueprints/ela-<grade>.json, counted across every question. The
// cross-subject literacy standards (RH, RST, WHST), writing (W) and
// listening (SL) are left out of this list.
//
// Kindergarten is K: node scripts/coverage.mjs math K
//
// Usage: node scripts/coverage.mjs              (everything)
//        node scripts/coverage.mjs --gaps        (only standards under the goal)
//        node scripts/coverage.mjs --goal 3      (goal per standard, default 3)
//        node scripts/coverage.mjs math 4        (one subject, or one grade)
//        node scripts/coverage.mjs --json        (machine-readable)
// Exits 1 when any standard has zero questions.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_GRADES, normGrade } from '../src/lib/grades.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const goalAt = args.indexOf('--goal');
const goal = goalAt >= 0 ? Number(args[goalAt + 1]) : 3;
const plain = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--goal');
const subjects = plain.find((a) => a === 'math' || a === 'ela') ? [plain.find((a) => a === 'math' || a === 'ela')] : ['math', 'ela'];
const gradeArg = plain.map(normGrade).find((g) => g != null);
const grades = gradeArg != null ? [gradeArg] : ALL_GRADES;
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const natural = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
const isElaCode = (c) => /^(RL|RI|L)\./.test(c);

const rows = [];
for (const subject of subjects) {
  for (const grade of grades) {
    const bp = load(`content/blueprints/${subject}-${grade}.json`);
    const items = load(`content/items/${subject}-${grade}.json`).items;
    const offered = new Map();
    for (const c of bp.claims) {
      if (subject === 'math' && c.claim !== 'm-c1') continue;
      for (const t of c.targets) for (const s of t.standards) {
        if (subject === 'ela' && !isElaCode(s.code)) continue;
        if (!offered.has(s.code)) offered.set(s.code, s.text);
      }
    }
    for (const [code, text] of [...offered].sort((a, b) => natural(a[0], b[0]))) {
      const uses = items.filter((it) => (it.standards || []).includes(code));
      const main = subject === 'math' ? uses.filter((it) => it.claim === 'm-c1') : uses;
      const types = {};
      for (const it of main) types[it.type] = (types[it.type] || 0) + 1;
      rows.push({ subject, grade, code, text, count: main.length, all: uses.length, types });
    }
  }
}

if (flag('--json')) {
  console.log(JSON.stringify({ goal, rows }, null, 1));
} else {
  let last = '';
  for (const r of rows) {
    if (flag('--gaps') && r.count >= goal) continue;
    const head = `${r.subject} grade ${r.grade}`;
    if (head !== last) { console.log(`\n${head}`); last = head; }
    const mark = r.count === 0 ? 'ZERO' : r.count < goal ? 'thin' : '    ';
    const all = r.subject === 'math' ? ` (all ${String(r.all).padStart(2)})` : '';
    const types = Object.entries(r.types).map(([t, n]) => `${t} ${n}`).join(', ');
    console.log(`  ${mark} ${r.code.padEnd(12)} ${String(r.count).padStart(3)}${all}  ${types}`);
  }
}

const sum = (list) => {
  const zero = list.filter((r) => r.count === 0).length;
  const under = list.filter((r) => r.count < goal).length;
  return `${list.length} standards, ${zero} with zero questions, ${under} under ${goal}`;
};
if (!flag('--json')) {
  console.log('');
  for (const s of subjects) console.log(`${s}: ${sum(rows.filter((r) => r.subject === s))}`);
}
process.exit(rows.some((r) => r.count === 0) ? 1 : 0);
