// Question types the builder and the student screen understand, with the
// names teachers see.

export const TYPES = {
  'multiple-choice': { name: 'Multiple choice', short: 'Multiple choice', auto: true },
  'multi-select': { name: 'Select all that apply', short: 'Select all', auto: true },
  numeric: { name: 'Typed answer (number or expression)', short: 'Typed answer', auto: true },
  'matching-table': { name: 'Matching table', short: 'Matching table', auto: true },
  'hot-text': { name: 'Select the sentences (hot text)', short: 'Hot text', auto: true },
  ebsr: { name: 'Two-part question (evidence)', short: 'Two-part', auto: true },
  'short-text': { name: 'Short written answer', short: 'Short answer', auto: false },
  'full-write': { name: 'Full writing task', short: 'Full write', auto: false },
  'drag-drop': { name: 'Drag and drop (sort or put in order)', short: 'Drag and drop', auto: true },
  graphing: { name: 'Graphing (plot points, lines and bars)', short: 'Graphing', auto: true },
};

// Types added in release 1.2. The builder gives them a small share in ELA,
// where the CAASPP blueprint lists none, so they still turn up in a build.
export const NEW_TYPES = ['drag-drop', 'graphing'];

// CAASPP reports item formats with its own names. Each maps to the nearest
// type this builder supports; hot spot questions are written as select all,
// and fill-in tables as typed answers.
export const FORMAT_TO_TYPE = {
  'equation-numeric': 'numeric',
  'multiple-choice': 'multiple-choice',
  'multi-select': 'multi-select',
  'matching-table': 'matching-table',
  'hot-text': 'hot-text',
  ebsr: 'ebsr',
  'short-text': 'short-text',
  'full-write': 'full-write',
  graphing: 'graphing',
  'fill-in-table': 'numeric',
  'drag-drop': 'drag-drop',
  'hot-spot': 'multi-select',
  'drop-down': 'multiple-choice',
};

export const CLAIM_SHORT = {
  'm-c1': 'Concepts and procedures',
  'm-c2': 'Problem solving',
  'm-c3': 'Communicating reasoning',
  'm-c4': 'Modeling and data analysis',
  'e-c1': 'Reading',
  'e-c2': 'Writing',
  'e-c3': 'Listening',
  'e-c4': 'Research',
};

export const MATH_DOMAINS = {
  OA: 'Operations and algebraic thinking',
  NBT: 'Number and operations in base ten',
  NF: 'Number and operations, fractions',
  MD: 'Measurement and data',
  G: 'Geometry',
  RP: 'Ratios and proportional relationships',
  NS: 'The number system',
  EE: 'Expressions and equations',
  SP: 'Statistics and probability',
  F: 'Functions',
  CC: 'Counting and cardinality',
  // High school standards are grouped by conceptual category.
  HSN: 'Number and quantity',
  HSA: 'Algebra',
  HSF: 'Functions',
  HSG: 'Geometry',
  HSS: 'Statistics and probability',
};

// 4.NBT.A.1 -> NBT; HSA.SSE.A.1 -> HSA (the conceptual category).
export const domainOf = (code) => {
  const s = String(code);
  if (/^HS[NAFGS]\./.test(s)) return s.slice(0, 3);
  return (s.split('.')[1] || '').replace(/[^A-Z]/g, '');
};

// A blank question of each type, used by "Write your own".
export function blankItem(type, base) {
  const common = {
    id: `own-${Math.random().toString(36).slice(2, 8)}`,
    subject: base.subject,
    grade: base.grade,
    claim: base.claim || (base.subject === 'math' ? 'm-c1' : 'e-c1'),
    target: base.target || '',
    standards: base.standards || [],
    dok: base.dok || 2,
    type,
    stem: '',
    own: true,
  };
  const abc = (n) => Array.from({ length: n }, (_, i) => ({ id: 'abcdef'[i], text: '' }));
  switch (type) {
    case 'multiple-choice': return { ...common, choices: abc(4), answer: 'a' };
    case 'multi-select': return { ...common, choices: abc(5), answer: ['a', 'b'] };
    case 'numeric': return { ...common, answer: [''] };
    case 'matching-table': return { ...common, columns: ['Yes', 'No'], rows: [{ id: 'r1', text: '' }, { id: 'r2', text: '' }, { id: 'r3', text: '' }], answer: { r1: 'Yes', r2: 'No', r3: 'Yes' } };
    case 'hot-text': return { ...common, selectable: [{ id: 's1', text: '' }, { id: 's2', text: '' }, { id: 's3', text: '' }, { id: 's4', text: '' }], answer: ['s1'] };
    case 'ebsr': return { ...common, stem: 'This question has two parts. Answer Part A, then Part B.', parts: [{ stem: 'Part A: ', choices: abc(4), answer: 'a' }, { stem: 'Part B: Which evidence supports the answer to Part A?', choices: abc(4), answer: 'a' }] };
    case 'short-text': return { ...common, answer: null, rubric: '2 points: \n1 point: \n0 points: ' };
    case 'full-write': return { ...common, answer: null, rubric: '4 points: \n3 points: \n2 points: \n1 point: ' };
    case 'drag-drop': return { ...common, mode: 'sort', tiles: [{ id: 't1', text: '' }, { id: 't2', text: '' }, { id: 't3', text: '' }, { id: 't4', text: '' }], bins: [{ id: 'b1', label: '' }, { id: 'b2', label: '' }], answer: { t1: 'b1', t2: 'b1', t3: 'b2', t4: 'b2' } };
    case 'graphing': return { ...common, graph: { kind: 'points', x: { min: 0, max: 10, step: 1 }, y: { min: 0, max: 10, step: 1 } }, answer: [[2, 3]] };
    default: return common;
  }
}
