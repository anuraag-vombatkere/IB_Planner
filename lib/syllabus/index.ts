import type { ChosenSubject, CustomTopic, Level, SyllabusProgress } from "@/lib/types";
import { languages } from "./data/languages";
import { math } from "./data/math";
import { sciences } from "./data/sciences";
import { societies } from "./data/societies";

const SOURCES: Record<string, string> = { ...languages, ...math, ...sciences, ...societies };

const ARTS = new Set(["visual-arts", "music", "theatre", "film", "dance"]);
const LANG_B = 2020;

/** First-assessment year of the official guide each outline was taken from. */
const GUIDE_YEAR: Record<string, number> = {
  physics: 2025, chemistry: 2025, biology: 2025, "design-technology": 2027, ess: 2026,
  "computer-science": 2027,
  "english-a-lit": 2021, "math-aa": 2021, "math-ai": 2021,
  economics: 2024, business: 2024, psychology: 2027, "spanish-ab": 2020,
};

/** What to tell the student about where this outline came from. */
export function outlineSource(id: string): { text: string; warn: boolean } {
  const year = GUIDE_YEAR[id] ?? (/-b$/.test(id) ? LANG_B : undefined);
  if (ARTS.has(id)) return { text: "IB Arts subjects are assessed through coursework and performance, with no written exam. Add your own topics if useful.", warn: true };
  if (!hasOutline(id)) return { text: "No outline for this subject yet. Add your own topics below.", warn: true };
  if (id === "english-a-langlit") return { text: "Paper 1 text types and the Paper 2 works your class studies.", warn: false };
  if (id === "french-ab") return { text: "Prescribed topics from the official ab initio guide (2020), translated into French. Topic wording not yet checked against the French edition.", warn: true };
  if (id === "hindi-b") return { text: "From the official IB guide, first assessment 2020, translated into Hindi (the IB publishes no Hindi edition).", warn: false };
  if (!year) return { text: "Starter outline, not yet checked against the official subject guide.", warn: true };
  return { text: `From the official IB guide, first assessment ${year}.`, warn: false };
}

export const hasOutline = (id: string) => id in SOURCES;

export interface Subtopic {
  id: string;
  title: string;
  /** Present when the line is examined at one level only. */
  only?: Level;
  customId?: string;
}
export interface Topic extends Subtopic {
  subtopics: Subtopic[];
}

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function parseLine(subjectId: string, raw: string): Subtopic {
  const match = raw.match(/\s*\[(HL|SL)\]$/);
  const title = match ? raw.slice(0, match.index).trim() : raw.trim();
  const code = title.match(/^([A-Z]{0,2}\d*(?:\.(?:\d+|[a-z]))?)\s/)?.[1];
  return { id: `${subjectId}/${slug(code || title)}${title.endsWith("(HL extension)") ? "-hl" : ""}`, title, only: match?.[1] as Level | undefined };
}

export function parseOutline(subjectId: string, text: string): Topic[] {
  const topics: Topic[] = [];
  // "[+HL]" is shorthand for a shared line followed by an HL-only extension.
  const lines = text.split("\n").flatMap((l) =>
    l.endsWith(" [+HL]") ? [l.slice(0, -6), `${l.slice(0, -6)} (HL extension) [HL]`] : [l]);
  for (const line of lines) {
    if (line.startsWith("# ")) topics.push({ ...parseLine(subjectId, line.slice(2)), subtopics: [] });
    else if (line.startsWith("- ")) topics.at(-1)?.subtopics.push(parseLine(subjectId, line.slice(2)));
  }
  return topics;
}

/** The tree a student sees: their level's content plus their own topics. */
export function syllabusFor(subject: ChosenSubject, custom: CustomTopic[]): Topic[] {
  const visible = (x: Subtopic) => !x.only || x.only === subject.level;
  const mine = custom.filter((c) => c.subject_name === subject.name);
  const toTopic = (c: CustomTopic): Subtopic => ({ id: c.id, title: c.title, customId: c.id });

  const base = parseOutline(subject.id, SOURCES[subject.id] ?? "").filter(visible);
  const extra: Topic[] = mine.filter((c) => !c.parent_id).map((c) => ({ ...toTopic(c), subtopics: [] }));
  return [...base, ...extra].map((t) => ({
    ...t,
    subtopics: [...t.subtopics.filter(visible), ...mine.filter((c) => c.parent_id === t.id).map(toTopic)],
  }));
}

/** Tickable rows: subtopics, or the topic itself when it has none. */
export const leaves = (topic: Topic): Subtopic[] => (topic.subtopics.length ? topic.subtopics : [topic]);

export interface Readiness {
  tested: number;
  done: number;
  percent: number;
}

/** Counts only rows visible in the current tree, so stale rows never skew it. */
export function readiness(topics: Topic[], rows: SyllabusProgress[]): Readiness {
  const ids = new Set(topics.flatMap(leaves).map((l) => l.id));
  const tested = rows.filter((r) => r.is_tested && ids.has(r.topic_id));
  const done = tested.filter((r) => r.is_completed).length;
  return { tested: tested.length, done, percent: tested.length ? Math.round((done / tested.length) * 100) : 0 };
}
