import type { Level } from "./types";

// Report-card grade estimates, following the "Notes" printed on the school report card.

export interface Paper {
  id: string;
  label: string;
  /** As typed, e.g. "32/40". */
  mark: string;
  /** Percent of the exam this paper is worth, as typed; blank when unknown. */
  weight: string;
}

export interface ExamStep {
  kind: "exam"; key: string; year: 1 | 2; label: string; full: string;
  /** Shown on the step when it isn't part of any report card formula. */
  note?: string;
  /** IA drafts are one piece of work, not exam papers. */
  ia?: boolean;
}
export interface ReportStep {
  kind: "report"; key: string; year: 1 | 2; label: string; full: string;
  /** Exam key -> share of the consolidated result, exactly as on the report card. */
  weights: Record<string, number>;
  /** Predicted grade = average of this consolidated score and that report's. */
  averageWith?: string;
}
export type Step = ExamStep | ReportStep;

const exam = (year: 1 | 2, key: string, label: string, full: string, extra?: Partial<ExamStep>): ExamStep =>
  ({ kind: "exam", key: `y${year}-${key}`, year, label, full, ...extra });

/** Every exam and report card, in the order they happen. */
export const STEPS: Step[] = [
  exam(1, "fa1", "FA 1", "Formative Assessment 1"),
  exam(1, "ct1", "CT 1", "Cyclic Test 1"),
  exam(1, "sem1", "Sem 1", "Semester 1 exam"),
  {
    kind: "report", key: "y1-r1", year: 1, label: "Sem 1 report", full: "Semester 1 report card",
    // SEM I: 5%(FA I) + 10%(CT I) + 20%(SEM I)
    weights: { "y1-fa1": 5, "y1-ct1": 10, "y1-sem1": 20 },
  },
  exam(1, "fa2", "FA 2", "Formative Assessment 2"),
  exam(1, "ct2", "CT 2", "Cyclic Test 2"),
  exam(1, "sem2", "Sem 2", "Semester 2 exam"),
  {
    kind: "report", key: "y1-r2", year: 1, label: "Year 1 report", full: "Year 1 overall report card",
    // SEM II: 5%(FA I) + 10%(CT I) + 5%(FA II) + 10%(CT II) + 20%(SEM I) + 50%(SEM II)
    weights: { "y1-fa1": 5, "y1-ct1": 10, "y1-fa2": 5, "y1-ct2": 10, "y1-sem1": 20, "y1-sem2": 50 },
  },
  exam(2, "fa1", "FA 1", "Formative Assessment 1", {
    note: "Year 2 FA 1 isn't part of the predicted grades formula, so these marks are for your own tracking.",
  }),
  exam(2, "ia", "IA draft", "Internal Assessment first draft", { ia: true }),
  exam(2, "sem1", "Sem 1", "Semester 1 exam"),
  {
    kind: "report", key: "y2-r1", year: 2, label: "Predicted grades", full: "Year 2 Semester 1 report & predicted grades",
    // Year 2 consolidated: 20% (IA first draft) + 80% (SEM I)
    weights: { "y2-ia": 20, "y2-sem1": 80 },
    // average of Year 1 consolidated and Year 2 consolidated
    averageWith: "y1-r2",
  },
];

export const examLabel = (key: string) => STEPS.find((s) => s.key === key)?.label ?? key;

/** "32/40" -> { score: 32, max: 40 }; null when blank or not a valid mark. */
export function parseMark(text: string): { score: number; max: number } | null {
  const m = text.trim().match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const score = Number(m[1]);
  const max = Number(m[2]);
  return max > 0 && score <= max ? { score, max } : null;
}

const parseWeight = (text: string) => {
  const n = Number(text.trim().replace(/%$/, ""));
  return text.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

export interface ExamResult {
  percent: number;
  score: number;
  max: number;
  /** True when every paper had a weight; otherwise marks were simply added up. */
  weighted: boolean;
}

/**
 * One subject's result in one exam. Papers combine by their weights when all
 * have one; otherwise by total marks (sum scored / sum max).
 */
export function examResult(papers: Paper[]): ExamResult | null {
  const valid = papers.map((p) => ({ mark: parseMark(p.mark), weight: parseWeight(p.weight) })).filter((p) => p.mark);
  if (!valid.length) return null;
  const score = valid.reduce((s, p) => s + p.mark!.score, 0);
  const max = valid.reduce((s, p) => s + p.mark!.max, 0);
  const weighted = valid.every((p) => p.weight !== null);
  const percent = weighted
    ? valid.reduce((s, p) => s + (p.weight! * p.mark!.score) / p.mark!.max, 0) / valid.reduce((s, p) => s + p.weight!, 0) * 100
    : (score / max) * 100;
  return { percent, score, max, weighted };
}

export interface SubjectExam { papers: Paper[]; absent: boolean }

export interface Consolidated {
  percent: number;
  points: number;
  /** Exams in the formula with no marks yet (and not marked absent). */
  missing: string[];
  /** Exams marked absent (Abs*) or late joiner (LJ), which switch the formula to raw marks. */
  absent: string[];
}

/**
 * Consolidated result for one subject on one report card.
 * Normally the weighted formula, rescaled to 100 (the Sem 1 weights add up to 35).
 * With any absent (Abs*) or late joiner (LJ) exam: (sum of marks scored) / (sum of max marks) * 100 over exams sat.
 * Exams not yet entered are left out, so early on this is a projection.
 */
export function consolidate(
  report: ReportStep, byExam: Record<string, SubjectExam | undefined>, table: Boundaries,
): Consolidated | null {
  const keys = Object.keys(report.weights);
  const absent = keys.filter((k) => byExam[k]?.absent);
  const sat = keys.filter((k) => !byExam[k]?.absent).map((k) => [k, examResult(byExam[k]?.papers ?? [])] as const);
  const done = sat.filter((x): x is readonly [string, ExamResult] => x[1] !== null);
  const missing = sat.filter((x) => x[1] === null).map((x) => x[0]);
  if (!done.length) return null;

  const percent = absent.length
    ? (done.reduce((s, [, r]) => s + r.score, 0) / done.reduce((s, [, r]) => s + r.max, 0)) * 100
    : done.reduce((s, [k, r]) => s + report.weights[k] * r.percent, 0) / done.reduce((s, [k]) => s + report.weights[k], 0);
  return { percent, points: toPoints(percent, table), missing, absent };
}

export type Boundaries = [points: number, minPercent: number][];

/** School grading tables from the report card. Ranges are whole percents (e.g. 75%-89%). */
export const CRITERIA: Record<"I" | "II", Boundaries> = {
  I: [[7, 90], [6, 75], [5, 60], [4, 45], [3, 35], [2, 20], [1, 0]],
  II: [[7, 85], [6, 70], [5, 55], [4, 40], [3, 30], [2, 20], [1, 0]],
};

// Grading Criteria-I as listed on the report card; everything listed under II is the rest.
const CRITERIA_I = new Set([
  "english-a-langlit|HL", "english-a-langlit|SL", "english-a-lit|HL", "french-b|SL",
  "hindi-b|HL", "hindi-b|SL", "spanish-ab|SL", "visual-arts|HL", "visual-arts|SL",
]);
const CRITERIA_II_IDS = new Set([
  "biology", "business", "chemistry", "design-technology", "economics", "ess", "french-ab",
  "history", "math-aa", "math-ai", "physics", "psychology",
]);

/**
 * Which grading table a subject uses. `listed` is false for subjects the report card
 * doesn't name (e.g. French B HL, Music); those follow the same kind of subject:
 * languages and arts use I, everything else II.
 */
export function criteriaFor(id: string, level: Level, group?: number): { name: "I" | "II"; listed: boolean } {
  if (CRITERIA_I.has(`${id}|${level}`)) return { name: "I", listed: true };
  if (CRITERIA_II_IDS.has(id) || id === "english-a-lit") return { name: "II", listed: true };
  return { name: group === 1 || group === 2 || group === 6 ? "I" : "II", listed: false };
}

/** Rounded to a whole percent first, since the school's ranges are whole numbers. */
export const toPoints = (percent: number, table: Boundaries) =>
  table.find(([, min]) => Math.round(percent) >= min)?.[0] ?? 1;

export const GRADES = ["7", "6", "5", "4", "3", "2"] as const;

/**
 * School-released predicted grade thresholds -> boundaries. Null until all six are
 * filled in as percents that go down from 7 to 2; `problem` says what's wrong.
 */
export function parseThresholds(minimums: Record<string, string> | undefined): { table: Boundaries | null; problem: string | null } {
  const values = GRADES.map((g) => (minimums?.[g] ?? "").trim().replace(/%$/, ""));
  if (values.every((v) => !v)) return { table: null, problem: null };
  const nums = values.map((v) => (v && Number.isFinite(Number(v)) ? Number(v) : NaN));
  if (nums.some(Number.isNaN)) return { table: null, problem: "Fill in a percent for every grade from 7 to 2." };
  if (nums.some((n) => n < 0 || n > 100)) return { table: null, problem: "Thresholds must be between 0 and 100." };
  if (nums.some((n, i) => i > 0 && n >= nums[i - 1])) return { table: null, problem: "Each grade needs a lower threshold than the grade above it." };
  return { table: [...GRADES.map((g, i) => [Number(g), nums[i]] as [number, number]), [1, 0]], problem: null };
}

export const reportStep = (key: string) => STEPS.find((s): s is ReportStep => s.kind === "report" && s.key === key);

export interface Predicted {
  percent: number;
  points: number;
  /** False when only one of the two years has marks, so it isn't a true average yet. */
  complete: boolean;
}

/**
 * "The average of Year 1 - Consolidated and Year 2 - Consolidated is mapped to the
 * predicted board thresholds." Uses whichever year exists until both do.
 */
export function predict(year1: Consolidated | null, year2: Consolidated | null, table: Boundaries): Predicted | null {
  const parts = [year1, year2].filter((x): x is Consolidated => x !== null);
  if (!parts.length) return null;
  const percent = parts.reduce((s, x) => s + x.percent, 0) / parts.length;
  return { percent, points: toPoints(percent, table), complete: parts.length === 2 && !year1!.missing.length && !year2!.missing.length };
}

/** "A student must secure minimum 4 points consolidated in each subject." */
export const PASS_POINTS = 4;
