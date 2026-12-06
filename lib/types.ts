import type { Paper } from "./grades";

export type Level = "HL" | "SL";

export interface ChosenSubject {
  id: string;
  name: string;
  level: Level;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  target_points: number;
  subjects: ChosenSubject[];
  onboarding_complete: boolean;
}

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
  column_name: string;
  ia_tag: string | null;
  created_at: string;
}

export const IA_STATUSES = [
  "Topic Selection",
  "Research",
  "First Draft",
  "Final Polish",
  "Submitted",
] as const;
export type IAStatus = (typeof IA_STATUSES)[number];

export interface InternalAssessment {
  id: string;
  user_id: string;
  subject_name: string;
  ia_tag: string;
  research_question: string;
  description: string;
  status: IAStatus;
  due_date: string | null;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_name: string;
  duration_seconds: number;
  logged_at: string;
}

export interface Exam {
  id: string;
  user_id: string;
  exam_name: string;
  /** First day of the exam. */
  exam_date: string;
  /** Subject name -> that subject's exam day (yyyy-mm-dd). */
  subject_dates: Record<string, string>;
}

/** A subject's day in this exam; exams from before per-subject dates use the exam's date. */
export const subjectDate = (exam: Exam, subject: string): string | null =>
  Object.keys(exam.subject_dates ?? {}).length ? exam.subject_dates[subject] ?? null : exam.exam_date;

export interface SyllabusProgress {
  id: string;
  user_id: string;
  exam_id: string;
  subject_name: string;
  topic_id: string;
  is_tested: boolean;
  is_completed: boolean;
}

export interface ImportantLink {
  id: string;
  user_id: string;
  title: string;
  url: string;
  category: string;
  notes: string;
}

export interface CustomTopic {
  id: string;
  user_id: string;
  subject_name: string;
  parent_id: string | null;
  title: string;
  created_at: string;
}

export interface ReportMark {
  id: string;
  user_id: string;
  exam_key: string;
  subject_name: string;
  papers: Paper[];
  absent: boolean;
}

export interface PredictedThreshold {
  id: string;
  user_id: string;
  subject_name: string;
  /** Grade ("7".."2") -> minimum percent, as typed. */
  minimums: Record<string, string>;
}
