import { columnColor, workspaces } from "./subjects";
import { subjectDate, type Exam, type InternalAssessment, type Profile, type Todo } from "./types";

export interface Deadline {
  id: string;
  date: string;
  title: string;
  kind: "Task" | "IA" | "Exam";
  color: string;
  context: string;
  done: boolean;
  /** For exams: which exam and subject this day is for. */
  exam?: { id: string; subject: string };
}

export const EXAM_COLOR = "#0e3f22";

export function allDeadlines(profile: Profile, todos: Todo[], ias: InternalAssessment[], exams: Exam[]): Deadline[] {
  const spaces = new Map(workspaces(profile.subjects).map((w) => [w.tag, w]));
  const list: Deadline[] = [
    // one entry per subject, on that subject's own exam day
    ...exams.flatMap((e) => profile.subjects.flatMap((s): Deadline[] => {
      const date = subjectDate(e, s.name);
      return date ? [{
        id: `${e.id}|${s.name}`, date, title: `${s.name}: ${e.exam_name}`, kind: "Exam", color: EXAM_COLOR,
        context: e.exam_name, done: false, exam: { id: e.id, subject: s.name },
      }] : [];
    })),
    ...todos.flatMap((t): Deadline[] => t.due_date
      ? [{ id: t.id, date: t.due_date, title: t.title, kind: "Task", color: columnColor(t.column_name, profile.subjects), context: t.column_name, done: t.completed }] : []),
    ...ias.flatMap((i): Deadline[] => {
      const space = spaces.get(i.ia_tag); // dropped subjects stay hidden
      return i.due_date && space
        ? [{ id: i.id, date: i.due_date, title: i.status === "Submitted" ? `${i.ia_tag} · Submitted` : `${i.ia_tag} · ${i.status} deadline`, kind: "IA", color: columnColor(space.column, profile.subjects), context: space.label, done: i.status === "Submitted" }] : [];
    }),
  ];
  return list.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
