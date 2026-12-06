"use client";

import { ChevronLeft, ChevronRight, FileText, Plus, TriangleAlert, X } from "lucide-react";
import { Fragment, useRef, useState } from "react";
import { useData } from "@/components/app/data-provider";
import { BentoCard, Empty, LevelTag, PageHeader, Tag } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  CRITERIA, GRADES, PASS_POINTS, STEPS, consolidate, criteriaFor, examLabel, examResult, parseMark, parseThresholds, predict, reportStep,
  type ExamStep, type Paper, type ReportStep, type SubjectExam,
} from "@/lib/grades";
import { sortSubjects, subjectInfo } from "@/lib/subjects";
import type { ChosenSubject } from "@/lib/types";
import { cn } from "@/lib/utils";

const pct = (n: number) => `${n.toFixed(1)}%`;
const newPaper = (label: string): Paper => ({ id: crypto.randomUUID(), label, mark: "", weight: "" });

function Disclaimer() {
  return (
    <div role="note" className="mb-6 flex gap-3 rounded-3xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
      <p>
        <strong>This is only an estimate.</strong>
      </p>
    </div>
  );
}

function Stepper({ index, onPick }: { index: number; onPick: (i: number) => void }) {
  return (
    <nav aria-label="Exams and report cards" className="mb-6 grid gap-3 md:grid-cols-[2fr_1fr]">
      {([1, 2] as const).map((year) => (
        <div key={year} className="rounded-3xl border bg-card p-3">
          <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">Year {year}</p>
          <ol className="flex flex-wrap items-center gap-1">
            {STEPS.map((s, i) => s.year !== year ? null : (
              <Fragment key={s.key}>
                {STEPS[i - 1]?.year === year && <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />}
                <li>
                  <button
                    type="button" onClick={() => onPick(i)} aria-current={i === index ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                      i === index ? "hero text-white" : s.kind === "report" ? "bg-mint text-forest hover:brightness-95" : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s.kind === "report" && <FileText className="size-3.5" />}{s.label}
                  </button>
                </li>
              </Fragment>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  );
}

function SubjectCard({ examKey, subject, ia }: { examKey: string; subject: ChosenSubject; ia?: boolean }) {
  const { report_marks, saveMarks } = useData();
  const row = report_marks.find((r) => r.exam_key === examKey && r.subject_name === subject.name);
  const [papers, setPapers] = useState<Paper[]>(() => row?.papers.length ? row.papers : [newPaper(ia ? "First draft" : "Paper 1")]);
  const [absent, setAbsent] = useState(row?.absent ?? false);
  const saved = useRef(JSON.stringify({ papers: row?.papers ?? [], absent: row?.absent ?? false }));

  function save(next = papers, nextAbsent = absent) {
    // blank rows aren't worth storing
    const keep = next.filter((p) => p.mark.trim() || p.weight.trim());
    const body = JSON.stringify({ papers: keep, absent: nextAbsent });
    if (body === saved.current) return;
    saved.current = body;
    void saveMarks({ exam_key: examKey, subject_name: subject.name, papers: keep, absent: nextAbsent });
  }

  const cols = ia ? "grid-cols-[1fr_6rem]" : "grid-cols-[1fr_5.5rem_4.5rem_2rem]";
  const edit = (id: string, changes: Partial<Paper>) => setPapers((list) => list.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  const result = examResult(papers);
  const weights = papers.filter((p) => parseMark(p.mark)).map((p) => p.weight.trim());
  const someWeights = weights.some(Boolean) && !weights.every(Boolean);
  const weightSum = weights.every(Boolean) && weights.length > 1 ? weights.reduce((s, w) => s + Number(w.replace(/%$/, "")), 0) : null;

  return (
    <BentoCard className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">{subject.name} <LevelTag level={subject.level} /></h3>
        {!absent && result && <span className="text-lg font-semibold text-forest tabular-nums">{pct(result.percent)}</span>}
      </div>

      <div className={cn("grid gap-2", absent && "opacity-50")}>
        <div className={cn("grid gap-2 px-1 text-xs text-muted-foreground", cols)}>
          <span>{ia ? "Piece" : "Paper"}</span><span>Marks</span>{!ia && <><span>Weight %</span><span /></>}
        </div>
        {papers.map((p, i) => {
          const bad = p.mark.trim() !== "" && !parseMark(p.mark);
          return (
            <div key={p.id} className={cn("grid items-center gap-2", cols)}>
              <Input
                aria-label={`Paper ${i + 1} name`} value={p.label} disabled={absent}
                onChange={(e) => edit(p.id, { label: e.target.value })} onBlur={() => save()}
              />
              <Input
                aria-label={`${p.label} marks, like 32/40`} placeholder={ia ? "18/24" : "32/40"} inputMode="decimal" value={p.mark} disabled={absent}
                aria-invalid={bad || undefined} onChange={(e) => edit(p.id, { mark: e.target.value })} onBlur={() => save()}
              />
              {!ia && <><Input
                aria-label={`${p.label} weight in percent`} placeholder="—" inputMode="decimal" value={p.weight} disabled={absent}
                onChange={(e) => edit(p.id, { weight: e.target.value })} onBlur={() => save()}
              />
              <Button
                variant="ghost" size="icon-sm" aria-label={`Remove ${p.label}`} disabled={absent || papers.length === 1}
                onClick={() => { const next = papers.filter((x) => x.id !== p.id); setPapers(next); save(next); }}
              ><X /></Button></>}
            </div>
          );
        })}
        {papers.some((p) => p.mark.trim() && !parseMark(p.mark)) && (
          <p className="text-xs text-destructive">Enter marks as scored/out of, like 32/40.</p>
        )}
        {!ia && (
          <Button
            variant="ghost" size="sm" className="justify-self-start" disabled={absent}
            onClick={() => { const next = [...papers, newPaper(`Paper ${papers.length + 1}`)]; setPapers(next); save(next); }}
          ><Plus /> Add paper</Button>
        )}
      </div>

      <div className="mt-auto grid gap-1 border-t pt-3 text-xs text-muted-foreground">
        {ia ? (
          <p>20% of this counts towards your Year 2 consolidated score.</p>
        ) : (
          <label className="flex items-center gap-2 text-sm text-foreground">
            <Checkbox checked={absent} onCheckedChange={(v) => { setAbsent(v); save(papers, v); }} />
            Absent with a valid reason (Abs*) or late joiner (LJ)
          </label>
        )}
        {!ia && !absent && result && (
          <p>{result.weighted ? "Papers combined by weight." : `${result.score}/${result.max} marks in total.`}</p>
        )}
        {!absent && someWeights && <p>Give every paper a weight to combine them by weight. Until then, marks are simply added up.</p>}
        {!absent && weightSum !== null && Math.abs(weightSum - 100) > 0.01 && <p>Weights add up to {weightSum}%, so they&apos;re scaled to 100%.</p>}
      </div>
    </BentoCard>
  );
}

function ExamView({ step, subjects }: { step: ExamStep; subjects: ChosenSubject[] }) {
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        {step.ia
          ? "Enter the mark your teacher gave your first IA draft in each subject, as scored/out of, like 18/24."
          : "Enter your marks for each paper as scored/out of, like 32/40. If you know how much each paper counts, add its weight; otherwise leave it blank and the marks are added up."}
      </p>
      {step.note && <p className="mb-4 rounded-2xl bg-mint p-3 text-sm text-forest">{step.note}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s) => <SubjectCard key={`${step.key}|${s.name}`} examKey={step.key} subject={s} ia={step.ia} />)}
      </div>
    </>
  );
}

function ThresholdRow({ subject }: { subject: ChosenSubject }) {
  const { predicted_thresholds, saveThresholds } = useData();
  const stored = predicted_thresholds.find((t) => t.subject_name === subject.name)?.minimums ?? {};
  const [draft, setDraft] = useState<Record<string, string>>(stored);
  const saved = useRef(JSON.stringify(stored));
  const { problem, table } = parseThresholds(draft);

  function save() {
    const clean = Object.fromEntries(GRADES.map((g) => [g, (draft[g] ?? "").trim()]).filter(([, v]) => v));
    const body = JSON.stringify(clean);
    if (body === saved.current) return;
    saved.current = body;
    void saveThresholds(subject.name, clean);
  }

  return (
    <tr className="border-b align-top last:border-0">
      <td className="p-3">
        <span className="flex items-center gap-2 font-medium">{subject.name} <LevelTag level={subject.level} /></span>
        <span className={cn("text-xs", problem ? "text-destructive" : "text-muted-foreground")}>
          {problem ?? (table ? "Using these thresholds" : "Not added yet")}
        </span>
      </td>
      {GRADES.map((g) => (
        <td key={g} className="p-3">
          <Input
            aria-label={`${subject.name}: minimum percent for a ${g}`} inputMode="decimal" placeholder="%"
            className="w-16 text-center" value={draft[g] ?? ""} aria-invalid={(problem && !!draft[g]?.trim()) || undefined}
            onChange={(e) => setDraft({ ...draft, [g]: e.target.value })} onBlur={save}
          />
        </td>
      ))}
    </tr>
  );
}

function ThresholdsEditor({ subjects }: { subjects: ChosenSubject[] }) {
  return (
    <BentoCard className="grid gap-3">
      <div>
        <h3 className="font-semibold">Predicted grade thresholds</h3>
        <p className="text-sm text-muted-foreground">
          Enter the thresholds your school releases: the minimum percent for each grade. Anything below the 2 threshold is a 1.
          Subjects without thresholds use the report card&apos;s grading criteria.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-3 font-medium">Subject</th>
              {GRADES.map((g) => <th key={g} className="p-3 font-medium">Grade {g}</th>)}
            </tr>
          </thead>
          <tbody>
            {subjects.map((s) => <ThresholdRow key={s.name} subject={s} />)}
          </tbody>
        </table>
      </div>
    </BentoCard>
  );
}

function ReportView({ step, subjects }: { step: ReportStep; subjects: ChosenSubject[] }) {
  const { report_marks, predicted_thresholds } = useData();
  const keys = Object.keys(step.weights);
  const prior = step.averageWith ? reportStep(step.averageWith) : undefined;
  const total = Object.values(step.weights).reduce((a, b) => a + b, 0);
  const rows = subjects.map((s) => {
    const byExam: Record<string, SubjectExam | undefined> = {};
    for (const r of report_marks) if (r.subject_name === s.name) byExam[r.exam_key] = r;
    const criteria = criteriaFor(s.id, s.level, subjectInfo(s.id)?.group);
    const table = CRITERIA[criteria.name];
    const consolidated = consolidate(step, byExam, table);
    const year1 = prior ? consolidate(prior, byExam, table) : null;
    const custom = parseThresholds(predicted_thresholds.find((t) => t.subject_name === s.name)?.minimums).table;
    const predicted = prior ? predict(year1, consolidated, custom ?? table) : null;
    // what the Points column shows: the predicted grade on that step, else the consolidated one
    const result = prior ? predicted : consolidated;
    return { subject: s, byExam, criteria, custom, consolidated, year1, predicted, result };
  });
  const done = rows.filter((r) => r.result);
  const points = done.reduce((sum, r) => sum + r.result!.points, 0);
  const projected = rows.some((r) => r.consolidated?.missing.length || r.year1?.missing.length);
  const oneYear = rows.some((r) => r.predicted && !r.predicted.complete && !(r.year1 && r.consolidated));
  const cell = (r: { percent: number } | null) => r ? pct(r.percent) : <span className="text-muted-foreground">—</span>;

  return (
    <div className="grid gap-4">
      <BentoCard className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Subject</th>
              {prior && <th className="p-4 text-right font-medium">Year 1 consolidated</th>}
              {keys.map((k) => <th key={k} className="p-4 text-right font-medium">{examLabel(k)} <span className="font-normal">· {step.weights[k]}%</span></th>)}
              <th className="p-4 text-right font-medium">{prior ? "Year 2 consolidated" : "Consolidated"}</th>
              {prior && <th className="p-4 text-right font-medium">Average</th>}
              <th className="p-4 text-right font-medium">{prior ? "Predicted grade" : "Points"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ subject, byExam, criteria, custom, consolidated, year1, predicted, result }) => (
              <tr key={subject.name} className="border-b last:border-0">
                <td className="p-4">
                  <span className="flex items-center gap-2 font-medium">{subject.name} <LevelTag level={subject.level} /></span>
                  <span className="text-xs text-muted-foreground">
                    {prior && custom ? "School thresholds" : <>Grading Criteria-{criteria.name}{!criteria.listed && " (assumed)"}</>}
                  </span>
                </td>
                {prior && <td className="p-4 text-right tabular-nums">{cell(year1)}</td>}
                {keys.map((k) => {
                  const r = byExam[k];
                  const res = r && !r.absent ? examResult(r.papers) : null;
                  return (
                    <td key={k} className="p-4 text-right tabular-nums">
                      {r?.absent ? <Tag>Abs*/LJ</Tag> : res ? pct(res.percent) : <span className="text-muted-foreground">—</span>}
                    </td>
                  );
                })}
                <td className="p-4 text-right font-medium tabular-nums">{cell(consolidated)}</td>
                {prior && <td className="p-4 text-right font-medium tabular-nums">{cell(predicted)}</td>}
                <td className="p-4 text-right">
                  {result ? (
                    <span className={cn("inline-flex min-w-8 justify-center rounded-full px-2 py-0.5 font-semibold", result.points < PASS_POINTS ? "bg-destructive/10 text-destructive" : "bg-mint text-forest")}>
                      {result.points}
                    </span>
                  ) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
          {done.length > 0 && (
            <tfoot className="border-t">
              <tr>
                <td colSpan={keys.length + (prior ? 4 : 2)} className="p-4 text-right font-medium">
                  {step.year === 2 ? "Predicted total" : "Total"}{done.length < rows.length && ` (${done.length} of ${rows.length} subjects)`}
                </td>
                <td className="p-4 text-right text-lg font-semibold text-forest">{points}<span className="text-sm font-normal text-muted-foreground">/{done.length * 7}</span></td>
              </tr>
            </tfoot>
          )}
        </table>
      </BentoCard>

      {!done.length && <Empty>Enter marks for the exams before this report card to see an estimate.</Empty>}

      <div className="grid gap-2 text-sm text-muted-foreground">
        <p>
          <strong className="text-foreground">How it&apos;s worked out:</strong>{" "}
          {prior && "Year 2 consolidated = "}
          {keys.map((k) => `${step.weights[k]}% ${examLabel(k)}`).join(" + ")}
          {total !== 100 && ` (adds up to ${total}%, so it's scaled up to 100%)`}.
          {prior && ` Year 1 consolidated = ${Object.keys(prior.weights).map((k) => `${prior.weights[k]}% ${examLabel(k)}`).join(" + ")}.
            Your predicted grade is the average of the two, mapped to your school's predicted grade thresholds.`}
        </p>
        {oneYear && <p className="text-amber-800">Only one year has marks for some subjects, so their prediction uses that year alone until both are entered.</p>}
        {projected && <p>Some exams aren&apos;t entered yet, so this is a projection from the ones you have.</p>}
        {rows.some((r) => r.consolidated?.absent.length || r.year1?.absent.length) && (
          <p>For subjects marked Abs*/LJ, the result is total marks scored ÷ total maximum marks × 100 across the exams you sat, as the report card says.</p>
        )}
        {!prior && done.some((r) => r.result!.points < PASS_POINTS) && (
          <p className="text-destructive">You need at least {PASS_POINTS} points consolidated in every subject to pass.</p>
        )}
        {(["I", "II"] as const).filter((n) => rows.some((r) => r.criteria.name === n && !(prior && r.custom))).map((n) => (
          <p key={n}>
            Grading Criteria-{n}: {CRITERIA[n].filter(([p]) => p > 1).map(([p, min]) => `${p} = ${min}%+`).join(", ")}, 1 = below 20%.
            Consolidated results are rounded to a whole percent first.
          </p>
        ))}
        {rows.some((r) => !r.criteria.listed && !(prior && r.custom)) && (
          <p className="text-amber-800">
            Subjects marked &quot;assumed&quot; aren&apos;t named in either grading table on the report card, so they use the table for similar subjects.
          </p>
        )}
      </div>

      {prior && <ThresholdsEditor subjects={subjects} />}
    </div>
  );
}

export default function GradesPage() {
  const { profile } = useData();
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const subjects = sortSubjects(profile.subjects);

  return (
    <>
      <PageHeader title="Grade Calculator" subtitle="Estimate your report card grades one exam at a time." />
      <Disclaimer />
      <Stepper index={index} onPick={setIndex} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Year {step.year} · Step {index + 1} of {STEPS.length}</p>
          <h2 className="text-xl font-semibold">{step.full}</h2>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft /> Back</Button>
          <Button disabled={index === STEPS.length - 1} onClick={() => setIndex(index + 1)}>Next <ChevronRight /></Button>
        </div>
      </div>

      {step.kind === "exam" ? <ExamView step={step} subjects={subjects} /> : <ReportView step={step} subjects={subjects} />}
    </>
  );
}
