"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronDown, Info, ListChecks, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/app/data-provider";
import { Bento, BentoCard, Empty, HatchedProgress, LevelTag, PageHeader, Tag } from "@/components/app/ui";
import { useSyllabus } from "@/components/app/use-syllabus";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { format, parseISO } from "date-fns";
import { daysUntil, shortDate } from "@/lib/format";
import { leaves, outlineSource, type Subtopic, type Topic } from "@/lib/syllabus";
import { sortSubjects } from "@/lib/subjects";
import { subjectDate, type ChosenSubject, type Exam } from "@/lib/types";
import { cn } from "@/lib/utils";

const when = (date: string) => {
  const n = daysUntil(date);
  return n === 0 ? "today" : n < 0 ? `${-n} days ago` : n === 1 ? "tomorrow" : `${n} days left`;
};

/** "12 Mar" or "12 – 20 Mar"-style range over the subjects' days. */
function examRange(exam: Exam) {
  const days = Object.values(exam.subject_dates ?? {}).filter(Boolean).sort();
  const first = days[0] ?? exam.exam_date;
  const last = days.at(-1) ?? exam.exam_date;
  return first === last ? shortDate(first) : `${shortDate(first)} – ${shortDate(last)}`;
}

function ExamDialog({ exam, onClose }: { exam: Exam | null; onClose: () => void }) {
  const { add, patch, remove, profile } = useData();
  const subjects = sortSubjects(profile.subjects);
  const [name, setName] = useState(exam?.exam_name ?? "");
  const [dates, setDates] = useState<Record<string, string>>(() =>
    Object.fromEntries(subjects.map((x) => [x.name, exam ? subjectDate(exam, x.name) ?? "" : ""])));
  const [all, setAll] = useState("");
  const chosen = Object.values(dates).filter(Boolean).sort();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const subject_dates = Object.fromEntries(Object.entries(dates).filter(([, d]) => d));
    const row = { exam_name: name.trim(), exam_date: chosen[0], subject_dates };
    const ok = exam ? await patch("exams", exam.id, row) : await add("exams", row);
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{exam ? "Edit exam" : "Add exam"}</DialogTitle>
          <DialogDescription>Each exam has its own list of tested topics. Set the day each subject sits it.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="e-name">Exam name</Label><Input id="e-name" autoComplete="off" placeholder="Mock Exams" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Dates</legend>
            <div className="flex gap-2">
              <Input aria-label="Date for every subject" type="date" value={all} onChange={(e) => setAll(e.target.value)} />
              <Button type="button" variant="outline" disabled={!all} onClick={() => setDates(Object.fromEntries(subjects.map((x) => [x.name, all])))}>
                Use for all
              </Button>
            </div>
            <div className="grid max-h-72 gap-2 overflow-y-auto rounded-2xl border p-3">
              {subjects.map((x) => (
                <div key={x.name} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                  <Label htmlFor={`e-date-${x.id}`} className="flex min-w-0 items-center gap-2 font-normal">
                    <span className="truncate">{x.name}</span> <LevelTag level={x.level} />
                  </Label>
                  <Input id={`e-date-${x.id}`} type="date" className="w-40" value={dates[x.name] ?? ""} onChange={(e) => setDates({ ...dates, [x.name]: e.target.value })} />
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Clear ${x.name} date`} disabled={!dates[x.name]}
                    onClick={() => setDates({ ...dates, [x.name]: "" })}><X /></Button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Leave a subject blank if it isn&apos;t part of this exam.</p>
          </fieldset>
          <div className="flex justify-between gap-2">
            {exam ? (
              <Button type="button" variant="destructive" onClick={() => { if (!confirming) return setConfirming(true); void remove("exams", exam.id); onClose(); }}>
                <Trash2 />{confirming ? "Delete exam and progress" : "Delete"}
              </Button>
            ) : <span />}
            <Button type="submit" disabled={!name.trim() || !chosen.length || busy}>{exam ? "Save exam" : "Add exam"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddTopic({ subject, parentId, label }: { subject: ChosenSubject; parentId: string | null; label: string }) {
  const { add } = useData();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim() && await add("custom_topics", { subject_name: subject.name, parent_id: parentId, title: title.trim() })) {
      setTitle("");
      setOpen(false);
    }
  }

  if (!open) return <Button variant="ghost" size="sm" className="text-forest" onClick={() => setOpen(true)}><Plus /> {label}</Button>;
  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input autoFocus aria-label={label} placeholder={label} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button type="submit" disabled={!title.trim()}>Add</Button>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}

/** Puts every topic of a subject on (or off) this exam in one go; revision ticks are kept. */
function AllTopicsButton({ topics, subject, exam }: { topics: Topic[]; subject: ChosenSubject; exam: Exam }) {
  const { syllabus_progress, saveProgress } = useData();
  const rows = topics.flatMap(leaves);
  const state = (id: string) => syllabus_progress.find((r) => r.exam_id === exam.id && r.subject_name === subject.name && r.topic_id === id);
  const all = rows.length > 0 && rows.every((r) => state(r.id)?.is_tested);
  if (!rows.length) return null;
  return (
    <Button
      variant={all ? "outline" : "default"} size="sm"
      onClick={() => void saveProgress(rows.map((r) => ({
        exam_id: exam.id, subject_name: subject.name, topic_id: r.id,
        is_tested: !all, is_completed: state(r.id)?.is_completed ?? false,
      })))}
    >
      {all ? <><X /> Remove all topics</> : <><ListChecks /> Add all topics</>}
    </Button>
  );
}

function TopicCard({ topic, subject, exam }: { topic: Topic; subject: ChosenSubject; exam: Exam }) {
  const { syllabus_progress, saveProgress, remove } = useData();
  const [open, setOpen] = useState(false);
  const rows = leaves(topic);
  const state = (id: string) => syllabus_progress.find((r) => r.exam_id === exam.id && r.subject_name === subject.name && r.topic_id === id);
  const tested = rows.filter((r) => state(r.id)?.is_tested);
  const done = tested.filter((r) => state(r.id)?.is_completed).length;

  const set = (items: Subtopic[], change: { is_tested?: boolean; is_completed?: boolean }) =>
    void saveProgress(items.map((i) => ({
      exam_id: exam.id, subject_name: subject.name, topic_id: i.id,
      is_tested: state(i.id)?.is_tested ?? false, is_completed: state(i.id)?.is_completed ?? false, ...change,
    })));

  async function removeCustom(item: Subtopic) {
    if (item.customId) await remove("custom_topics", item.customId);
  }

  const percent = tested.length ? Math.round((done / tested.length) * 100) : 0;
  return (
    <div className="rounded-2xl border">
      <div className="flex items-center gap-3 p-3">
        <Checkbox
          aria-label={`Revised all of ${topic.title}`}
          disabled={!tested.length}
          checked={tested.length > 0 && done === tested.length}
          onCheckedChange={(v) => set(tested, { is_completed: v })}
        />
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <span className="min-w-0">
            <span className="text-sm font-semibold">{topic.title}</span>
            {topic.only && <Tag className="ml-2">{topic.only} only</Tag>}
            <span className="block text-xs text-muted-foreground">{tested.length ? `${done}/${tested.length} revised` : "Not on this exam"}</span>
          </span>
        </button>
        {tested.length > 0 && <HatchedProgress className="hidden w-24 sm:block" label={`${topic.title} revised`} value={percent} />}
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="hidden sm:inline">All on exam</span>
          <Switch aria-label={`All of ${topic.title} on the exam`} checked={tested.length === rows.length} onCheckedChange={(v) => set(rows, { is_tested: v })} />
        </label>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <ul className="border-t px-3 py-1">
              {rows.map((r) => {
                const s = state(r.id);
                const on = s?.is_tested ?? false;
                return (
                  <li key={r.id} className="flex items-center gap-3 border-b py-2.5 last:border-0">
                    <Checkbox aria-label={`Revised ${r.title}`} disabled={!on} checked={on && (s?.is_completed ?? false)} onCheckedChange={(v) => set([r], { is_completed: v })} />
                    <span className={cn("min-w-0 flex-1 text-sm", !on && "text-muted-foreground", on && s?.is_completed && "line-through")}>
                      {r.title}{r.only && <Tag className="ml-2">{r.only} only</Tag>}
                    </span>
                    {r.customId && <Button variant="ghost" size="icon-xs" aria-label={`Delete ${r.title}`} onClick={() => void removeCustom(r)}><Trash2 /></Button>}
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="hidden sm:inline">On the exam</span>
                      <Switch aria-label={`${r.title} on the exam`} checked={on} onCheckedChange={(v) => set([r], { is_tested: v })} />
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap justify-between gap-2 px-3 pb-3">
              <AddTopic subject={subject} parentId={topic.id} label="Add subtopic" />
              {topic.customId && topic.subtopics.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => { topic.subtopics.forEach((s) => void removeCustom(s)); void removeCustom(topic); }}><Trash2 /> Delete topic</Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SyllabusPage() {
  const { exams } = useData();
  const { trees, forSubject, forExam } = useSyllabus();
  const sorted = [...exams].sort((a, b) => a.exam_date.localeCompare(b.exam_date));
  const [examId, setExamId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState(trees[0].subject.id);
  const [dialog, setDialog] = useState<"add" | Exam | null>(null);

  const exam = sorted.find((e) => e.id === examId) ?? sorted[0];
  const tree = trees.find((t) => t.subject.id === subjectId) ?? trees[0];
  const source = outlineSource(tree.subject.id);
  const ready = exam && forSubject(exam.id, tree.subject.name);

  return (
    <>
      <PageHeader title="Exam Syllabus" subtitle="Your subjects, at your level. Mark what's tested, then tick off revision.">
        <Button onClick={() => setDialog("add")}><Plus /> Add Exam</Button>
      </PageHeader>

      {!exam ? (
        <Empty className="p-10">Add your first exam to start tracking which topics are tested.</Empty>
      ) : (
        <>
          <div className="no-scrollbar -mx-4 mb-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
            {sorted.map((e) => {
              const on = e.id === exam.id;
              return (
                <button key={e.id} type="button" aria-pressed={on} onClick={() => setExamId(e.id)}
                  className={cn("w-60 shrink-0 rounded-3xl border p-4 text-left", on ? "hero border-transparent" : "bg-card hover:border-emerald-brand")}>
                  <span className="block truncate font-semibold">{e.exam_name}</span>
                  <span className={cn("mt-1 flex items-center gap-1 text-xs", on ? "text-white/75" : "text-muted-foreground")}><CalendarDays className="size-3.5" />{examRange(e)} · {when(e.exam_date)}</span>
                  <span className="mt-3 block text-2xl font-semibold">{forExam(e.id).percent}% <span className="text-xs font-normal opacity-75">ready</span></span>
                </button>
              );
            })}
          </div>

          <Bento className="lg:grid-cols-[18rem_1fr]">
            <BentoCard className="self-start p-3">
              <ul className="no-scrollbar flex gap-1 overflow-x-auto lg:grid">
                {trees.map(({ subject }) => {
                  const r = forSubject(exam.id, subject.name);
                  const on = subject.id === tree.subject.id;
                  return (
                    <li key={subject.id} className="w-48 shrink-0 lg:w-auto">
                      <button type="button" aria-pressed={on} onClick={() => setSubjectId(subject.id)} className={cn("w-full rounded-2xl p-3 text-left", on ? "bg-mint" : "hover:bg-muted")}>
                        <span className="flex items-center gap-2 text-sm font-medium"><span className="min-w-0 flex-1 truncate">{subject.name}</span><LevelTag level={subject.level} /></span>
                        <span className="mt-1 block text-xs text-muted-foreground">{subjectDate(exam, subject.name) ? shortDate(subjectDate(exam, subject.name)!) : "No date"}</span>
                        <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><HatchedProgress className="h-2 flex-1" label={`${subject.name} readiness`} value={r.percent} />{r.percent}%</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </BentoCard>
            <BentoCard>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-semibold">{tree.subject.name} <LevelTag level={tree.subject.level} /></h2>
                <div className="flex flex-wrap gap-2">
                  <AllTopicsButton topics={tree.topics} subject={tree.subject} exam={exam} />
                  <Button variant="outline" size="sm" onClick={() => setDialog(exam)}><Pencil /> Edit {exam.exam_name}</Button>
                </div>
              </div>
              {(() => {
                const day = subjectDate(exam, tree.subject.name);
                return (
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <CalendarDays className="size-4" />
                    {day ? <>{format(parseISO(day), "EEEE d MMMM")} · {when(day)}</> : <>No date for this subject. <button type="button" className="text-forest underline" onClick={() => setDialog(exam)}>Add one</button></>}
                  </p>
                );
              })()}
              <p className="mt-2 text-sm text-muted-foreground"><strong className="text-foreground">{ready!.percent}% ready for {exam.exam_name}</strong> · {ready!.done} of {ready!.tested} tested topics revised</p>
              <HatchedProgress className="mt-2 mb-4" label={`Ready for ${exam.exam_name}`} value={ready!.percent} />
              <p className={cn("mb-4 flex gap-2 text-xs", source.warn ? "rounded-2xl bg-mint p-3 text-forest" : "text-muted-foreground")}>
                <Info className="size-4 shrink-0" />{source.text}
              </p>
              <div className="grid gap-2" key={`${exam.id}-${tree.subject.id}`}>
                {tree.topics.map((t) => <TopicCard key={t.id} topic={t} subject={tree.subject} exam={exam} />)}
              </div>
              <div className="mt-3"><AddTopic key={tree.subject.id} subject={tree.subject} parentId={null} label="Add custom topic" /></div>
            </BentoCard>
          </Bento>
        </>
      )}
      {dialog && <ExamDialog exam={dialog === "add" ? null : dialog} onClose={() => setDialog(null)} />}
    </>
  );
}
