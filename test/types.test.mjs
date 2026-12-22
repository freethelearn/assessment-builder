// Drag and drop, graphing and listening (release 1.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreItem, isAnswered } from '../src/lib/score.js';
import { parseNumber, snap, formatValue, labelEvery, emptyGraph } from '../src/lib/graph.js';
import { typeShares } from '../src/lib/plan.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

const pts = (item, r) => scoreItem(item, r).points;

const plane = (kind, answer, extra = {}) => ({ id: 'g', type: 'graphing', graph: { kind, x: { min: -5, max: 5, step: 1 }, y: { min: -5, max: 5, step: 1 }, ...extra }, answer });

test('graphing: points count in any order, and only the right number of them', () => {
  const it = plane('points', [[1, 2], [-3, 4]]);
  assert.equal(pts(it, [[-3, 4], [1, 2]]), 1);
  assert.equal(pts(it, [[1, 2]]), 0);
  assert.equal(pts(it, [[1, 2], [-3, 4], [0, 0]]), 0);
  assert.equal(pts(it, [[2, 1], [-3, 4]]), 0);
});

test('graphing: a line counts from any two different points on it', () => {
  const it = plane('line', [[0, 1], [1, 3]]);
  assert.equal(pts(it, [[-2, -3], [2, 5]]), 1);
  assert.equal(pts(it, [[2, 5], [0, 1]]), 1);
  assert.equal(pts(it, [[0, 1], [0, 1]]), 0);
  assert.equal(pts(it, [[0, 1], [1, 4]]), 0);
  assert.equal(pts(it, [[0, 1]]), 0);
  assert.ok(!isAnswered(it, [[0, 1]]));
  const vertical = plane('line', [[2, 0], [2, 3]]);
  assert.equal(pts(vertical, [[2, -4], [2, 5]]), 1);
});

test('graphing: tolerance is per question', () => {
  const exact = plane('points', [[2, 2]]);
  const near = plane('points', [[2, 2]], { tolerance: 1 });
  assert.equal(pts(exact, [[3, 2]]), 0);
  assert.equal(pts(near, [[3, 2]]), 1);
  assert.equal(pts(near, [[4, 2]]), 0);
});

test('graphing: number lines, bars and line plots', () => {
  const nl = { type: 'graphing', graph: { kind: 'numberline', x: { min: 0, max: 1, step: 0.25, denominator: 4 } }, answer: [0.75] };
  assert.equal(pts(nl, [0.75]), 1);
  assert.equal(pts(nl, [0.5]), 0);
  const bars = { type: 'graphing', graph: { kind: 'bars', categories: ['A', 'B', 'C'], y: { min: 0, max: 20, step: 2 } }, answer: [4, 10, 6] };
  assert.equal(pts(bars, [4, 10, 6]), 1);
  assert.equal(pts(bars, [4, 10, null]), 0);
  assert.ok(!isAnswered(bars, [4, 10, null]));
  const lp = { type: 'graphing', graph: { kind: 'lineplot', ticks: ['1/4', '1/2', '3/4'] }, answer: [2, 0, 3] };
  assert.equal(pts(lp, [2, 0, 3]), 1);
  assert.equal(pts(lp, [2, 1, 3]), 0);
  assert.deepEqual(emptyGraph(lp), [0, 0, 0]);
  assert.ok(!isAnswered(lp, [0, 0, 0]));
});

test('graphing helpers: typed numbers, snapping and labels', () => {
  assert.equal(parseNumber('3/4'), 0.75);
  assert.equal(parseNumber('-2'), -2);
  assert.equal(parseNumber('1 1/2'), 1.5);
  assert.equal(parseNumber('−3'), -3);
  assert.equal(parseNumber('abc'), null);
  assert.equal(snap(0.6, { min: 0, max: 1, step: 0.25 }), 0.5);
  assert.equal(snap(9, { min: 0, max: 5, step: 1 }), 5);
  assert.equal(formatValue(0.75, { denominator: 4 }), '3/4');
  assert.equal(formatValue(1, { denominator: 4 }), '1');
  assert.equal(formatValue(0.5, { denominator: 4 }), '2/4');
  assert.equal(labelEvery({ min: -10, max: 10, step: 1 }), 2);
});

const sortItem = { type: 'drag-drop', mode: 'sort', tiles: [{ id: 't1', text: '2' }, { id: 't2', text: '3' }, { id: 't3', text: '4' }], bins: [{ id: 'even', label: 'Even' }, { id: 'odd', label: 'Odd' }], answer: { t1: 'even', t2: 'odd', t3: 'even' } };

test('drag and drop: sorting needs every tile in its group', () => {
  assert.equal(pts(sortItem, { t1: 'even', t2: 'odd', t3: 'even' }), 1);
  assert.equal(pts(sortItem, { t1: 'even', t2: 'odd' }), 0);
  assert.equal(pts(sortItem, { t1: 'odd', t2: 'odd', t3: 'even' }), 0);
  assert.ok(!isAnswered(sortItem, { t1: 'even' }));
});

test('drag and drop: order, distractors, equal tiles and other correct orders', () => {
  const it = { type: 'drag-drop', mode: 'order', layout: 'row', tiles: [{ id: 'a', text: '3' }, { id: 'b', text: '×' }, { id: 'c', text: '4' }, { id: 'd', text: '=' }, { id: 'e', text: '12' }, { id: 'f', text: '7' }, { id: 'g', text: '4' }], answer: ['a', 'b', 'c', 'd', 'e'], alsoAccept: [['c', 'b', 'a', 'd', 'e']] };
  assert.equal(pts(it, ['a', 'b', 'c', 'd', 'e']), 1);
  assert.equal(pts(it, ['a', 'b', 'g', 'd', 'e']), 1, 'a tile with the same text counts the same');
  assert.equal(pts(it, ['c', 'b', 'a', 'd', 'e']), 1, 'alsoAccept');
  assert.equal(pts(it, ['a', 'b', 'f', 'd', 'e']), 0, 'distractor');
  assert.equal(pts(it, ['a', 'b', 'c', 'd', null]), 0);
  assert.ok(!isAnswered(it, ['a', 'b', 'c', 'd', null]));
});

test('typeShares maps CAASPP graphing and drag and drop to the new types', () => {
  const s = typeShares(load('content/blueprints/math-5.json'));
  assert.ok(s.graphing > 0);
  assert.ok(s['drag-drop'] > 0);
});
