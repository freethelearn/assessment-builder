// The question bank has the release 1.2 question types in every grade, kindergarten to grade 8 and grade 11.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_GRADES } from '../src/lib/grades.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const grades = ALL_GRADES;

test('every math grade has at least 8 drag and drop or graphing questions, with both types', () => {
  for (const g of grades) {
    const items = load(`content/items/math-${g}.json`).items;
    const drag = items.filter((i) => i.type === 'drag-drop').length;
    const graph = items.filter((i) => i.type === 'graphing').length;
    assert.ok(drag + graph >= 8, `math ${g}: ${drag} drag, ${graph} graphing`);
    assert.ok(drag >= 2 && graph >= 2, `math ${g}: ${drag} drag, ${graph} graphing`);
  }
});

test('every ELA grade has 2 or more listening sets of 3 to 5 questions, and drag and drop questions', () => {
  for (const g of grades) {
    const ps = load(`content/passages/ela-${g}.json`).passages.filter((p) => p.kind === 'listening');
    const items = load(`content/items/ela-${g}.json`).items;
    assert.ok(ps.length >= 2, `ela ${g}: ${ps.length} listening sets`);
    for (const p of ps) {
      const n = items.filter((i) => i.passage === p.id).length;
      assert.ok(n >= 3 && n <= 5, `${p.id}: ${n} questions`);
    }
    assert.ok(items.some((i) => i.type === 'drag-drop'), `ela ${g}: no drag and drop`);
  }
});
