// Grades the builder knows. Kindergarten is "K"; every other grade is a
// number. Kindergarten to grade 2 are not tested by CAASPP: their blueprints
// follow the grade 3 structure moved down. Grade 11 follows the Smarter
// Balanced high school blueprint.

export const ALL_GRADES = ['K', 1, 2, 3, 4, 5, 6, 7, 8, 11];

// "k", "K", 0 and "0" all mean kindergarten; "4" means 4.
export function normGrade(g) {
  if (g == null) return null;
  const s = String(g).trim().toUpperCase();
  if (s === 'K' || s === '0' || s === 'TK') return s === 'TK' ? null : 'K';
  const n = Number(s);
  return Number.isInteger(n) && ALL_GRADES.includes(n) ? n : null;
}

// The grades a district turned on, in order, without repeats or unknowns.
export function normGrades(list) {
  const set = new Set((Array.isArray(list) ? list : []).map(normGrade).filter((g) => g != null));
  return ALL_GRADES.filter((g) => set.has(g));
}

export const gradeLabel = (g) => (normGrade(g) === 'K' ? 'Kindergarten' : `Grade ${g}`);
export const gradeShort = (g) => (normGrade(g) === 'K' ? 'K' : String(g));
// Kindergarten to grade 2: pictures, read-aloud, a number keypad, larger type.
export const isYoung = (g) => ['K', 1, 2].includes(normGrade(g));
// Grades CAASPP does not test (the blueprint is moved down, not the state's).
export const notStateTested = isYoung;

// Directions for young students on screen, and the same directions on paper.
export const YOUNG_DIRECTIONS = 'Listen to each question. Press Read to me to hear it again. Then choose or type your answer.';
export const YOUNG_PAPER_DIRECTIONS = 'Your teacher will read each question to you. Then circle or write your answer.';
