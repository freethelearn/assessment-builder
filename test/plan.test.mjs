import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allocate, buildAssessment, typeShares, swapCandidates } from '../src/lib/plan.js';
import { scoreItem, numericMatches, isAnswered } from '../src/lib/score.js';
import { emptyGraph } from '../src/lib/graph.js';
import { ALL_GRADES, isYoung } from '../src/lib/grades.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

test('allocate gives exactly n and never more than the bank has', () => {
  const c = allocate(10, { numeric: 0.4, 'multiple-choice': 0.15, 'matching-table': 0.2 }, { numeric: 3, 'multiple-choice': 10, 'matching-table': 10 });
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), 10);
  assert.ok(c.numeric <= 3);
});

test('allocate follows the shares when the bank allows', () => {
  const c = allocate(20, { numeric: 0.5, 'multiple-choice': 0.25, 'matching-table': 0.25 }, { numeric: 50, 'multiple-choice': 50, 'matching-table': 50 });
  assert.deepEqual(c, { numeric: 10, 'multiple-choice': 5, 'matching-table': 5 });
});

test('allocate stops at the bank size', () => {
  const c = allocate(40, { numeric: 1 }, { numeric: 4, 'multiple-choice': 2 });
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), 6);
});

for (const g of ALL_GRADES) {
  test(`math grade ${g}: a 15-question build has 15 distinct questions`, () => {
    const items = load(`content/items/math-${g}.json`).items;
    const bp = load(`content/blueprints/math-${g}.json`);
    const { items: chosen } = buildAssessment({ pool: items, n: 15, shares: typeShares(bp), seed: 1, subject: 'math' });
    assert.equal(chosen.length, 15);
    assert.equal(new Set(chosen.map((i) => i.id)).size, 15);
    const s = swapCandidates(chosen[0], items, new Set(chosen.map((i) => i.id)));
    assert.ok(s.every((x) => x.type === chosen[0].type));
  });
  test(`ela grade ${g}: ${isYoung(g) ? 'no full write' : 'full write comes last'} and passages stay grouped`, () => {
    const items = load(`content/items/ela-${g}.json`).items;
    const ps = load(`content/passages/ela-${g}.json`).passages;
    const bp = load(`content/blueprints/ela-${g}.json`);
    const { items: chosen } = buildAssessment({ pool: items, n: 20, shares: typeShares(bp), seed: 3, subject: 'ela', passageOrder: ps.map((p) => p.id), fullWrite: true });
    if (isYoung(g)) assert.ok(chosen.every((i) => i.type !== 'full-write'));
    else assert.equal(chosen.at(-1).type, 'full-write');
    // A full write always comes last; it may show an article again so students can reread it.
    const seq = chosen.filter((i) => i.type !== 'full-write').map((i) => i.passage || '-');
    const seen = new Set();
    let prev = null;
    for (const p of seq) { if (p !== prev) { assert.ok(!seen.has(p), `passage ${p} split`); seen.add(p); prev = p; } }
  });
}

test('every auto-scored question scores full marks on its own key and zero on an empty answer', () => {
  let n = 0;
  for (const subj of ['math', 'ela']) for (const g of ALL_GRADES) {
    for (const it of load(`content/items/${subj}-${g}.json`).items) {
      let r;
      if (it.type === 'numeric') r = it.answer[0];
      else if (it.type === 'ebsr') r = it.parts.map((p) => p.answer);
      else r = JSON.parse(JSON.stringify(it.answer));
      const s = scoreItem(it, r);
      if (!s.auto) continue;
      n++;
      assert.equal(s.points, s.max, `${it.id} does not score on its own key`);
      assert.ok(isAnswered(it, r), `${it.id}: its own key does not count as answered`);
      for (const empty of [undefined, null, '', [], {}]) assert.equal(scoreItem(it, empty).points, 0, `${it.id} scores on an empty answer (${JSON.stringify(empty)})`);
      if (it.type === 'graphing') assert.equal(scoreItem(it, emptyGraph(it)).points, 0, `${it.id} scores on a blank graph`);
      if (it.type === 'drag-drop') assert.equal(scoreItem(it, it.mode === 'sort' ? {} : it.answer.map(() => null)).points, 0, `${it.id} scores with no tiles placed`);
    }
  }
  assert.ok(n > 1700);
});

test('numeric answers accept equal values', () => {
  assert.ok(numericMatches('0.75', ['3/4']));
  assert.ok(numericMatches(' 1,200 ', ['1200']));
  assert.ok(numericMatches('2 1/2', ['5/2']));
  assert.ok(!numericMatches('4/3', ['3/4']));
});
