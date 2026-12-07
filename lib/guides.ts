import { subjectInfo } from "./subjects";
import type { Level } from "./types";

export type Weights = [label: string, percent: number][];

const same = (w: Weights) => ({ HL: w, SL: w });
const science = same([["Paper 1", 36], ["Paper 2", 44], ["IA", 20]]);
const maths = {
  SL: [["Paper 1", 40], ["Paper 2", 40], ["IA", 20]] as Weights,
  HL: [["Paper 1", 30], ["Paper 2", 30], ["Paper 3", 20], ["IA", 20]] as Weights,
};
const langA = {
  SL: [["Paper 1", 35], ["Paper 2", 35], ["Individual oral", 30]] as Weights,
  HL: [["Paper 1", 35], ["Paper 2", 25], ["HL essay", 20], ["Individual oral", 20]] as Weights,
};
const langB = same([["Paper 1", 25], ["Paper 2", 50], ["Individual oral", 25]]);

const WEIGHTS: Record<string, Record<Level, Weights>> = {
  physics: science,
  chemistry: science,
  biology: science,
  "math-aa": maths,
  "math-ai": maths,
  economics: {
    SL: [["Paper 1", 30], ["Paper 2", 40], ["IA", 30]],
    HL: [["Paper 1", 20], ["Paper 2", 30], ["Paper 3", 30], ["IA", 20]],
  },
  business: {
    SL: [["Paper 1", 35], ["Paper 2", 35], ["IA", 30]],
    HL: [["Paper 1", 25], ["Paper 2", 30], ["Paper 3", 25], ["IA", 20]],
  },
  psychology: {
    SL: [["Paper 1", 35], ["Paper 2", 35], ["IA", 30]],
    HL: [["Paper 1", 25], ["Paper 2", 25], ["Paper 3", 30], ["IA", 20]],
  },
  history: {
    SL: [["Paper 1", 30], ["Paper 2", 45], ["IA", 25]],
    HL: [["Paper 1", 20], ["Paper 2", 25], ["Paper 3", 35], ["IA", 20]],
  },
  "design-technology": {
    SL: [["Paper 1", 20], ["Paper 2", 40], ["IA", 40]],
    HL: [["Paper 1", 25], ["Paper 2", 45], ["IA", 30]],
  },
  "computer-science": {
    SL: [["Paper 1", 35], ["Paper 2", 35], ["IA", 30]],
    HL: [["Paper 1", 40], ["Paper 2", 40], ["IA", 20]],
  },
  ess: {
    SL: [["Paper 1", 25], ["Paper 2", 50], ["IA", 25]],
    HL: [["Paper 1", 30], ["Paper 2", 50], ["IA", 20]],
  },
};

/** Null when the breakdown hasn't been confirmed; the UI says so. */
export function weightsFor(id: string, level: Level | null): Weights | null {
  if (id === "tok") return [["Essay", 67], ["Exhibition", 33]];
  if (!level) return null;
  if (WEIGHTS[id]) return WEIGHTS[id][level];
  const group = subjectInfo(id)?.group;
  if (group === 1) return langA[level];
  if (group === 2) return langB[level];
  return null;
}
