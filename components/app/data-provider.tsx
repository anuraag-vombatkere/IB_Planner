"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  CustomTopic, Exam, ImportantLink, InternalAssessment, PredictedThreshold, Profile, ReportMark, StudySession, SyllabusProgress, Todo,
} from "@/lib/types";
import { createClient } from "@/utils/supabase/client";

interface Tables {
  todos: Todo;
  internal_assessments: InternalAssessment;
  study_sessions: StudySession;
  exams: Exam;
  syllabus_progress: SyllabusProgress;
  important_links: ImportantLink;
  custom_topics: CustomTopic;
  report_marks: ReportMark;
  predicted_thresholds: PredictedThreshold;
}
type TableName = keyof Tables;
type State = { [K in TableName]: Tables[K][] };
type ProgressInput = Pick<SyllabusProgress, "exam_id" | "subject_name" | "topic_id" | "is_tested" | "is_completed">;
type MarksInput = Pick<ReportMark, "exam_key" | "subject_name" | "papers" | "absent">;

const TABLES: TableName[] = [
  "todos", "internal_assessments", "study_sessions", "exams", "syllabus_progress", "important_links", "custom_topics", "report_marks", "predicted_thresholds",
];
const EMPTY: State = {
  todos: [], internal_assessments: [], study_sessions: [], exams: [],
  syllabus_progress: [], important_links: [], custom_topics: [], report_marks: [], predicted_thresholds: [],
};

interface DataContext extends State {
  profile: Profile;
  loading: boolean;
  error: string | null;
  reload: () => void;
  add: <K extends TableName>(table: K, row: Omit<Partial<Tables[K]>, "id" | "user_id">) => Promise<boolean>;
  patch: <K extends TableName>(table: K, id: string, changes: Partial<Tables[K]>) => Promise<boolean>;
  remove: (table: TableName, id: string) => Promise<boolean>;
  saveProgress: (rows: ProgressInput[]) => Promise<boolean>;
  saveMarks: (row: MarksInput) => Promise<boolean>;
  saveThresholds: (subject_name: string, minimums: Record<string, string>) => Promise<boolean>;
}

const Ctx = createContext<DataContext | null>(null);

export function useData() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useData must be used inside DataProvider");
  return value;
}

type Row = { id: string };
const put = <T extends Row>(list: T[], row: T) =>
  list.some((x) => x.id === row.id) ? list.map((x) => (x.id === row.id ? row : x)) : [...list, row];

const PAGE = 1000; // PostgREST's default row cap

export function DataProvider({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const [supabase] = useState(createClient);
  const [state, setState] = useState<State>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const setTable = useCallback(<K extends TableName>(table: K, fn: (rows: Tables[K][]) => Tables[K][]) => {
    setState((prev) => ({ ...prev, [table]: fn(prev[table]) }));
  }, []);

  const fetchTable = useCallback(async (table: TableName) => {
    const rows: unknown[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase.from(table).select("*").order("id").range(from, from + PAGE - 1);
      if (error) {
        // grade tables are newer than the rest: until schema.sql is re-run, the planner still loads
        if ((table === "report_marks" || table === "predicted_thresholds") && error.code === "PGRST205") return rows;
        throw error;
      }
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }, [supabase]);

  useEffect(() => {
    let active = true;
    Promise.all(TABLES.map(async (t) => [t, await fetchTable(t)] as const))
      .then((entries) => {
        if (!active) return;
        setState(Object.fromEntries(entries) as unknown as State);
        setError(null);
      })
      .catch((e: { message?: string }) => active && setError(e.message ?? "Could not reach the database"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [attempt, fetchTable]);

  // Other tabs and devices. RLS already limits events to this user's rows.
  useEffect(() => {
    const channel = supabase.channel("planner");
    (["todos", "internal_assessments"] as const).forEach((table) => {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, (e) => {
        if (e.eventType === "DELETE") setTable(table, (rows) => (rows as Row[]).filter((r) => r.id !== e.old.id) as never);
        else setTable(table, (rows) => put(rows as Row[], e.new as Row) as never);
      });
    });
    channel.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [supabase, setTable]);

  const value = useMemo<DataContext>(() => {
    const fail = (message: string) => {
      toast.error("Couldn't save your change", { description: message });
      return false;
    };
    // Optimistic writes that fail are undone by re-reading that table.
    const resync = (table: TableName) =>
      fetchTable(table).then((rows) => setTable(table, () => rows as never)).catch(() => undefined);

    return {
      ...state,
      profile,
      loading,
      error,
      reload: () => { setLoading(true); setAttempt((n) => n + 1); },

      async add(table, row) {
        const { data, error } = await supabase
          .from(table).insert({ ...row, user_id: profile.user_id }).select().single();
        if (error) return fail(error.message);
        setTable(table, (rows) => put(rows as Row[], data as Row) as never);
        return true;
      },

      async patch(table, id, changes) {
        setTable(table, (rows) => rows.map((r) => (r.id === id ? { ...r, ...changes } : r)));
        const { error } = await supabase.from(table).update(changes as Record<string, unknown>).eq("id", id);
        if (!error) return true;
        await resync(table);
        return fail(error.message);
      },

      async remove(table, id) {
        setTable(table, (rows) => (rows as Row[]).filter((r) => r.id !== id) as never);
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (!error) {
          // the database cascades exam deletes to their progress rows
          if (table === "exams") setTable("syllabus_progress", (rows) => rows.filter((r) => r.exam_id !== id));
          return true;
        }
        await resync(table);
        return fail(error.message);
      },

      async saveProgress(rows) {
        if (!rows.length) return true;
        const key = (r: ProgressInput) => `${r.exam_id}|${r.subject_name}|${r.topic_id}`;
        const merge = (list: SyllabusProgress[], incoming: SyllabusProgress[]) => {
          const map = new Map(list.map((r) => [key(r), r]));
          incoming.forEach((r) => map.set(key(r), { ...map.get(key(r)), ...r }));
          return [...map.values()];
        };
        const full = rows.map((r) => ({ ...r, user_id: profile.user_id }));
        setTable("syllabus_progress", (list) => merge(list, full.map((r) => ({ ...r, id: `tmp-${key(r)}` }))));
        const { error } = await supabase
          .from("syllabus_progress")
          .upsert(full, { onConflict: "user_id,exam_id,subject_name,topic_id" });
        if (!error) return true;
        await resync("syllabus_progress");
        return fail(error.message);
      },

      async saveMarks(row) {
        const same = (r: ReportMark) => r.exam_key === row.exam_key && r.subject_name === row.subject_name;
        setTable("report_marks", (list) => {
          const old = list.find(same);
          return old ? list.map((r) => (same(r) ? { ...r, ...row } : r)) : [...list, { ...row, id: `tmp-${row.exam_key}|${row.subject_name}`, user_id: profile.user_id }];
        });
        const { data, error } = await supabase
          .from("report_marks")
          .upsert({ ...row, user_id: profile.user_id }, { onConflict: "user_id,exam_key,subject_name" })
          .select().single();
        if (error) {
          await resync("report_marks");
          return fail(error.message);
        }
        setTable("report_marks", (list) => list.map((r) => (same(r) ? (data as ReportMark) : r)));
        return true;
      },

      async saveThresholds(subject_name, minimums) {
        const same = (r: PredictedThreshold) => r.subject_name === subject_name;
        setTable("predicted_thresholds", (list) => list.some(same)
          ? list.map((r) => (same(r) ? { ...r, minimums } : r))
          : [...list, { id: `tmp-${subject_name}`, user_id: profile.user_id, subject_name, minimums }]);
        const { data, error } = await supabase
          .from("predicted_thresholds")
          .upsert({ subject_name, minimums, user_id: profile.user_id }, { onConflict: "user_id,subject_name" })
          .select().single();
        if (error) {
          await resync("predicted_thresholds");
          return fail(error.message);
        }
        setTable("predicted_thresholds", (list) => list.map((r) => (same(r) ? (data as PredictedThreshold) : r)));
        return true;
      },
    };
  }, [state, profile, loading, error, supabase, setTable, fetchTable]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
