"use client";

import { useMemo } from "react";
import { leaves, readiness, syllabusFor, type Readiness } from "@/lib/syllabus";
import { useData } from "./data-provider";

/** Syllabus trees for the student's subjects at their level, plus readiness. */
export function useSyllabus() {
  const { profile, custom_topics, syllabus_progress } = useData();
  return useMemo(() => {
    const trees = profile.subjects.map((subject) => ({ subject, topics: syllabusFor(subject, custom_topics) }));
    const forSubject = (examId: string, name: string): Readiness => {
      const tree = trees.find((t) => t.subject.name === name);
      return readiness(tree?.topics ?? [], syllabus_progress.filter((r) => r.exam_id === examId && r.subject_name === name));
    };
    const sum = (list: Readiness[]): Readiness => {
      const tested = list.reduce((n, r) => n + r.tested, 0);
      const done = list.reduce((n, r) => n + r.done, 0);
      return { tested, done, percent: tested ? Math.round((done / tested) * 100) : 0 };
    };
    const forExam = (examId: string) => sum(trees.map((t) => forSubject(examId, t.subject.name)));
    // Mastery: share of the whole syllabus revised for at least one exam.
    const done = new Set(syllabus_progress.filter((r) => r.is_tested && r.is_completed).map((r) => `${r.subject_name}|${r.topic_id}`));
    const all = trees.flatMap((t) => t.topics.flatMap(leaves).map((l) => `${t.subject.name}|${l.id}`));
    const mastered = all.filter((k) => done.has(k)).length;
    const mastery = { tested: all.length, done: mastered, percent: all.length ? Math.round((mastered / all.length) * 100) : 0 };
    return { trees, forSubject, forExam, mastery };
  }, [profile.subjects, custom_topics, syllabus_progress]);
}
