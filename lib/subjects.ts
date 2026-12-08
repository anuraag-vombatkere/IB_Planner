import type { ChosenSubject, Level } from "./types";

export interface SubjectInfo {
  id: string;
  name: string;
  group: number;
  /** Levels the IB offers this subject at. */
  levels: Level[];
}

export const GROUPS: Record<number, string> = {
  1: "Language & Literature",
  2: "Language Acquisition",
  3: "Individuals & Societies",
  4: "Sciences",
  5: "Mathematics",
  6: "The Arts",
};

const BOTH: Level[] = ["HL", "SL"];
const SL: Level[] = ["SL"];
const s = (group: number, id: string, name: string, levels = BOTH): SubjectInfo => ({ id, name, group, levels });

export const SUBJECTS: SubjectInfo[] = [
  s(1, "english-a-langlit", "English A Lang & Lit"),
  s(1, "english-a-lit", "English A Literature"),
  s(2, "french-b", "French B"),
  s(2, "hindi-b", "Hindi B"),
  s(2, "chinese-b", "Chinese B"),
  s(2, "spanish-ab", "Spanish ab initio", SL),
  s(2, "french-ab", "French ab initio", SL),
  s(3, "economics", "Economics"),
  s(3, "business", "Business Management"),
  s(3, "history", "History"),
  s(3, "psychology", "Psychology"),
  s(4, "physics", "Physics"),
  s(4, "chemistry", "Chemistry"),
  s(4, "biology", "Biology"),
  s(4, "ess", "Environmental Systems & Societies"),
  s(4, "design-technology", "Design Technology"),
  s(4, "computer-science", "Computer Science"),
  s(5, "math-aa", "Math AA"),
  s(5, "math-ai", "Math AI"),
  s(6, "visual-arts", "Visual Arts"),
  s(6, "music", "Music"),
  s(6, "theatre", "Theatre"),
  s(6, "film", "Film"),
  s(6, "dance", "Dance"),
];

const BY_ID = new Map(SUBJECTS.map((x) => [x.id, x]));
export const subjectInfo = (id: string) => BY_ID.get(id);

export const TOK_EE = "TOK / EE";
export const EPS_COLLEGE = "EPS / College";
export const OTHERS = "Others";

/**
 * Display names for the non-subject columns. Tasks store the raw column name,
 * so rename columns here rather than changing the constants above.
 */
const COLUMN_TITLES: Record<string, string> = { [TOK_EE]: "TOK & EE", [EPS_COLLEGE]: "Extracurriculars & College" };
export const columnTitle = (column: string) => COLUMN_TITLES[column] ?? column;

export const iaTagFor = (subjectName: string) => `${subjectName} IA`;

/** Stored HL first, then SL (3 HL + 3 SL, or 4 HL + 2 SL). */
export const sortSubjects = (list: ChosenSubject[]) =>
  [...list].sort((a, b) => a.level.localeCompare(b.level) || (subjectInfo(a.id)?.group ?? 9) - (subjectInfo(b.id)?.group ?? 9));

export interface Workspace {
  /** Subject id; absent for EE and TOK. */
  id?: string;
  tag: string;
  subject: string;
  column: string;
  label: string;
}

/** The 8 IA workspaces: one per subject, plus EE and TOK. */
export const workspaces = (subjects: ChosenSubject[]): Workspace[] => [
  ...subjects.map((x) => ({ id: x.id, tag: iaTagFor(x.name), subject: x.name, column: x.name, label: x.name })),
  { tag: "EE", subject: "Extended Essay", column: TOK_EE, label: "Extended Essay" },
  { tag: "TOK", subject: "TOK", column: TOK_EE, label: "Theory of Knowledge" },
];

export const boardColumns = (subjects: ChosenSubject[]) => [...subjects.map((x) => x.name), TOK_EE, EPS_COLLEGE, OTHERS];

export const tagsForColumn = (column: string, subjects: ChosenSubject[]) =>
  workspaces(subjects).filter((w) => w.column === column).map((w) => w.tag);

/** Colorblind-validated categorical order; always shown beside a text label. */
const COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948", "#5b7083"];
export const columnColor = (column: string, subjects: ChosenSubject[]) => {
  const i = boardColumns(subjects).indexOf(column);
  return i < 0 ? "#8a948d" : COLORS[i];
};

/** Returns a problem message, or null when the selection is valid. */
export function validateSelection(list: ChosenSubject[]): string | null {
  const hl = list.filter((x) => x.level === "HL").length;
  const sl = list.filter((x) => x.level === "SL").length;
  if (hl + sl !== 6 || (hl !== 3 && hl !== 4))
    return `Choose 3 HL and 3 SL, or 4 HL and 2 SL subjects (${hl} HL, ${sl} SL so far).`;
  if (new Set(list.map((x) => x.id)).size !== 6) return "Each subject can only be chosen once.";
  if (list.some((x) => !subjectInfo(x.id)?.levels.includes(x.level))) return "One of these subjects isn't offered at that level.";
  if (list.filter((x) => subjectInfo(x.id)?.group === 5).length > 1) return "Only one Mathematics course can be taken.";
  return null;
}

/** Non-blocking: standard diplomas cover groups 1-5, but schools vary. */
export const missingGroups = (list: ChosenSubject[]) => {
  const have = new Set(list.map((x) => subjectInfo(x.id)?.group));
  // ESS counts for group 4 as well as group 3
  if (list.some((x) => x.id === "ess")) { have.add(3); have.add(4); }
  return [1, 2, 3, 4, 5].filter((g) => !have.has(g));
};
