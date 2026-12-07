"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { AutosaveText } from "@/components/app/autosave";
import { useData } from "@/components/app/data-provider";
import { AddTask, TaskCard, byPriority } from "@/components/app/tasks";
import { Bento, BentoCard, Dot, Empty, HatchedProgress, LevelTag, PageHeader, Tag } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { columnColor, workspaces, type Workspace } from "@/lib/subjects";
import { IA_STATUSES } from "@/lib/types";
import { cn } from "@/lib/utils";

const DEFAULT_PROMPTS = {
  question: "Research question",
  questionHint: "What are you investigating?",
  notes: "Description and methodology notes",
  notesHint: "Method, variables, sources, feedback from your teacher…",
  note: "",
  /** Hide the question field and show a single notes box. */
  notesOnly: false,
};

/** Individual orals that only need a notes box. */
const NOTES_ONLY = new Set(["french-b", "french-ab", "hindi-b", "chinese-b", "spanish-ab"]);

/** Field labels that match how each internal assessment is set. */
function promptsFor(space: Workspace) {
  if (space.id && NOTES_ONLY.has(space.id))
    return { ...DEFAULT_PROMPTS, notes: "Notes", notesHint: "Anything for your individual oral…", notesOnly: true };
  if (space.tag === "TOK") return { ...DEFAULT_PROMPTS, question: "Essay title / exhibition prompt" };
  // Language A: language and literature guide, first assessment 2026
  if (space.id === "english-a-langlit")
    return {
      ...DEFAULT_PROMPTS,
      question: "Global issue",
      questionHint: "A specific issue that is wide in scale, transnational and felt in everyday local contexts",
      notes: "Work, body of work and extracts",
      notesHint: "The literary work and non-literary body of work, an extract of up to 40 lines from each, and practice notes…",
      note: "Your IA is the individual oral: 10 minutes on how your global issue is presented in one literary work and one non-literary body of work, then 5 minutes of teacher questions.",
    };
  // Computer science guide, first assessment 2027
  if (space.id === "computer-science")
    return {
      ...DEFAULT_PROMPTS,
      question: "Problem and client",
      questionHint: "The problem you're solving with software, and who it's for",
      notes: "Solution notes",
      notesHint: "Success criteria, planning, system design, development progress, testing and evaluation…",
      note: "Your IA is the computational solution: a coded product you build for a problem of your choice, documented and shown in a video.",
    };
  return DEFAULT_PROMPTS;
}

function IAWorkspace({ space }: { space: Workspace }) {
  const { internal_assessments, todos, patch, add } = useData();
  const ia = internal_assessments.find((i) => i.ia_tag === space.tag);
  const tasks = todos.filter((t) => t.ia_tag === space.tag).sort(byPriority);
  const done = tasks.filter((t) => t.completed).length;

  if (!ia)
    return (
      <Empty>
        This workspace hasn&apos;t been created yet.
        <Button className="mx-auto mt-3 flex" onClick={() => void add("internal_assessments", { subject_name: space.subject, ia_tag: space.tag })}>Create {space.label} workspace</Button>
      </Empty>
    );

  const step = IA_STATUSES.indexOf(ia.status);
  const prompts = promptsFor(space);
  return (
    <Bento className="lg:grid-cols-5">
      <BentoCard className="lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5">
            {IA_STATUSES.map((s, i) => (
              <button key={s} type="button" aria-pressed={s === ia.status} onClick={() => void patch("internal_assessments", ia.id, { status: s })}
                className={cn("rounded-full px-3 py-1.5 text-xs font-medium", s === ia.status ? "hero" : i < step ? "bg-mint text-forest" : "hatched text-muted-foreground")}>
                {s}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="ia-due" className="whitespace-nowrap">Internal deadline</Label>
            <Input id="ia-due" type="date" className="w-auto" value={ia.due_date ?? ""} onChange={(e) => void patch("internal_assessments", ia.id, { due_date: e.target.value || null })} />
          </div>
        </div>
      </BentoCard>
      <BentoCard className="lg:col-span-3">
        {prompts.note && <p className="mb-3 rounded-2xl bg-mint p-3 text-xs text-forest">{prompts.note}</p>}
        {!prompts.notesOnly && (
          <>
            <Label htmlFor="rq" className="mb-2 font-semibold">{prompts.question}</Label>
            <AutosaveText id="rq" rows={3} placeholder={prompts.questionHint} value={ia.research_question} onSave={(v) => patch("internal_assessments", ia.id, { research_question: v })} />
          </>
        )}
        <Label htmlFor="desc" className={cn("mb-2 font-semibold", !prompts.notesOnly && "mt-3")}>{prompts.notes}</Label>
        <AutosaveText id="desc" className="min-h-52" placeholder={prompts.notesHint} value={ia.description} onSave={(v) => patch("internal_assessments", ia.id, { description: v })} />
      </BentoCard>
      <BentoCard className="lg:col-span-2">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Tasks</h2><Tag>{space.tag}</Tag></div>
        {tasks.length > 0 && <HatchedProgress className="mb-3" label={`${space.tag} tasks done`} value={Math.round((done / tasks.length) * 100)} />}
        <AddTask column={space.column} fixedTag={space.tag} />
        <ul className="mt-3 grid gap-2">
          <AnimatePresence initial={false}>{tasks.map((t) => <TaskCard key={t.id} todo={t} />)}</AnimatePresence>
        </ul>
        {!tasks.length && <Empty className="mt-3">Tasks you add here also appear on your To-Do Board.</Empty>}
      </BentoCard>
    </Bento>
  );
}

export default function IAPage() {
  const { profile, internal_assessments, todos } = useData();
  const spaces = workspaces(profile.subjects);
  const [active, setActive] = useState(spaces[0].tag);
  const space = spaces.find((s) => s.tag === active) ?? spaces[0];

  return (
    <>
      <PageHeader title="Internal Assessments" subtitle="One workspace per subject, plus your EE and TOK." />
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:grid md:grid-cols-4 md:px-1">
        {spaces.map((w) => {
          const on = w.tag === space.tag;
          const subject = profile.subjects.find((s) => s.name === w.subject);
          const openTasks = todos.filter((t) => t.ia_tag === w.tag && !t.completed).length;
          return (
            <button key={w.tag} type="button" aria-pressed={on} onClick={() => setActive(w.tag)}
              className={cn("w-52 shrink-0 rounded-2xl border p-3 text-left transition-colors md:w-auto", on ? "hero border-transparent" : "bg-card hover:border-emerald-brand")}>
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Dot color={columnColor(w.column, profile.subjects)} className={on ? "ring-2 ring-white/60" : ""} />
                <span className="min-w-0 flex-1 truncate">{w.label}</span>
                {subject && <LevelTag level={subject.level} />}
              </span>
              <span className={cn("mt-1 block text-xs", on ? "text-white/75" : "text-muted-foreground")}>
                {internal_assessments.find((i) => i.ia_tag === w.tag)?.status ?? "Not started"} · {openTasks} open
              </span>
            </button>
          );
        })}
      </div>
      <motion.div key={space.tag} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><IAWorkspace space={space} /></motion.div>
    </>
  );
}
