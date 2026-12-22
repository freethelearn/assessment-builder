// Kindergarten, grades 1 and 2, and grade 11: grade names, pictures and the
// shape of the new blueprints and banks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_GRADES, normGrade, normGrades, gradeLabel, isYoung } from '../src/lib/grades.js';
import { checkToken, tokenSpeech, tokensIn, speakPictures } from '../src/lib/pictures.js';
import { spoken } from '../src/lib/speech.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

test('grade names: K, 0 and "k" mean kindergarten; TK and unknown grades are dropped', () => {
  assert.equal(normGrade('k'), 'K');
  assert.equal(normGrade(0), 'K');
  assert.equal(normGrade('0'), 'K');
  assert.equal(normGrade('11'), 11);
  assert.equal(normGrade('TK'), null);
  assert.equal(normGrade(9), null);
  assert.deepEqual(normGrades([11, '2', 'k', 2, 12, 'TK']), ['K', 2, 11]);
  assert.equal(gradeLabel('K'), 'Kindergarten');
  assert.equal(gradeLabel(11), 'Grade 11');
  assert.ok(isYoung('K') && isYoung(1) && isYoung(2) && !isYoung(3) && !isYoung(11));
});

test('the site config offers every grade, kindergarten to grade 8 and grade 11', () => {
  assert.deepEqual(normGrades(load('site.config.json').grades), ALL_GRADES);
});

test('picture tokens are checked, and speech never gives away a count, time or value', () => {
  assert.equal(checkToken('apple', '7'), '');
  assert.ok(checkToken('apple', '25'));
  assert.ok(checkToken('dinosaur', '1'));
  assert.equal(checkToken('clock', '3:30'), '');
  assert.ok(checkToken('clock', '3:07'));
  assert.equal(checkToken('tenframe', '8'), '');
  for (const [name, arg] of [['apple', '7'], ['clock', '3:30'], ['coins', 'q,d,n'], ['tenframe', '8'], ['blocks', '2,4'], ['tally', '6']]) {
    const said = tokenSpeech(name, arg);
    assert.ok(said.length > 0, name);
    assert.ok(!/\d/.test(said), `${name} says ${said}`);
  }
  assert.deepEqual(tokensIn('Count [[apple:3]] and [[pear:2]].').map((t) => t.name), ['apple', 'pear']);
  assert.ok(!/\d/.test(speakPictures('How many? [[star:9]]')));
});

test('read-aloud says math signs as words', () => {
  assert.equal(spoken('What is $5 - 3$?').replace(/\s+/g, ' '), 'What is 5 minus 3?');
  assert.match(spoken('$4 + 2 = 6$'), /4 plus 2 equals 6/);
  assert.match(spoken('$3 \\times 4$'), /3 times 4/);
});

test('kindergarten to grade 2 blueprints follow the grade 3 claims and are marked as not a state test', () => {
  const g3 = load('content/blueprints/math-3.json');
  for (const g of ['K', 1, 2]) {
    for (const subj of ['math', 'ela']) {
      const bp = load(`content/blueprints/${subj}-${g}.json`);
      assert.equal(bp.grade, g);
      assert.match(bp.note || '', /not/i, `${subj}-${g} needs a note saying it is not a state test`);
      assert.deepEqual(bp.claims.map((c) => c.claim), (subj === 'math' ? g3 : load('content/blueprints/ela-3.json')).claims.map((c) => c.claim));
    }
    const ela = load(`content/blueprints/ela-${g}.json`);
    const c2 = ela.claims.find((c) => c.claim === 'e-c2');
    assert.ok(c2.targets.every((t) => !/Level 4/.test(t.doks)), `ela-${g} keeps no full write target`);
  }
});

test('kindergarten to grade 2 banks have no full writes and use pictures; grade 11 has full writes and graphing', () => {
  for (const g of ['K', 1, 2]) {
    const items = load(`content/items/ela-${g}.json`).items;
    assert.ok(items.every((i) => i.type !== 'full-write'), `ela ${g}`);
    assert.ok(items.some((i) => i.type === 'short-text'), `ela ${g} needs short answers`);
  }
  assert.ok(load('content/items/math-K.json').items.filter((i) => tokensIn(JSON.stringify(i)).length).length >= 20);
  assert.ok(load('content/items/ela-11.json').items.filter((i) => i.type === 'full-write').length >= 2);
  const m11 = load('content/items/math-11.json').items;
  for (const d of ['HSN', 'HSA', 'HSF', 'HSG', 'HSS']) assert.ok(m11.some((i) => i.standards[0].startsWith(d)), d);
  assert.ok(m11.filter((i) => i.type === 'graphing').length >= 8);
});

test('every new grade has 3 passages (one informational with sources) and 2 listening sets', () => {
  for (const g of ['K', 1, 2, 11]) {
    const ps = load(`content/passages/ela-${g}.json`).passages;
    assert.equal(ps.filter((p) => p.kind !== 'listening').length, 3, `ela ${g}`);
    assert.equal(ps.filter((p) => p.kind === 'listening').length, 2, `ela ${g}`);
    const inf = ps.filter((p) => p.kind === 'informational');
    assert.ok(inf.length >= 1 && inf.every((p) => p.sources?.length), `ela ${g}`);
  }
});
