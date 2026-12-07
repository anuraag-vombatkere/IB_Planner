"use client";

import { AnimatePresence, LayoutGroup } from "framer-motion";
import { useState } from "react";
import { useData } from "@/components/app/data-provider";
import { AddTask, TaskCard, byPriority } from "@/components/app/tasks";
import { Bento, BentoCard, Dot, LevelTag, PageHeader, Picker, Segmented } from "@/components/app/ui";
import { EPS_COLLEGE, TOK_EE, boardColumns, columnColor, tagsForColumn, workspaces } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const TITLES: Record<string, string> = { [TOK_EE]: "TOK & EE", [EPS_COLLEGE]: "EPS & College" };
const ALL = "All tags";
const SHOW = ["All", "Open", "Done"] as const;

export default function TodosPage() {
  const { profile, todos, patch } = useData();
  const [tag, setTag] = useState(ALL);
  const [show, setShow] = useState<(typeof SHOW)[number]>("All");
  const [over, setOver] = useState<string | null>(null);

  const columns = boardColumns(profile.subjects);
  const former = [...new Set(todos.map((t) => t.column_name))].filter((c) => !columns.includes(c));
  const shown = [...columns, ...former];
  const visible = todos
    .filter((t) => (tag === ALL || t.ia_tag === tag) && (show === "All" || t.completed === (show === "Done")))
    .sort(byPriority);

  function drop(e: React.DragEvent, column: string) {
    e.preventDefault();
    setOver(null);
    const todo = todos.find((t) => t.id === e.dataTransfer.getData("text/plain"));
    if (!todo || todo.column_name === column) return;
    // A tag only makes sense in its own column.
    const keep = todo.ia_tag && tagsForColumn(column, profile.subjects).includes(todo.ia_tag);
    void patch("todos", todo.id, { column_name: column, ia_tag: keep ? todo.ia_tag : null });
  }

  return (
    <>
      <PageHeader title="To-Do Board" subtitle="Tasks with an IA tag also show on that IA's page.">
        <Segmented id="todo-show" label="Show" value={show} onChange={setShow} options={SHOW} />
        <Picker label="Filter by IA tag" value={tag} onChange={setTag} size="sm" className="rounded-full"
          options={[ALL, ...workspaces(profile.subjects).map((w) => w.tag)].map((v) => ({ value: v, label: v }))} />
      </PageHeader>

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:hidden">
        {shown.map((c, i) => (
          <button key={c} type="button" className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium"
            onClick={() => document.getElementById(`col-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <Dot color={columnColor(c, profile.subjects)} className="size-2" />{TITLES[c] ?? c}
          </button>
        ))}
      </div>

      <LayoutGroup>
        <Bento className="pb-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((column, i) => {
            const rows = visible.filter((t) => t.column_name === column);
            const subject = profile.subjects.find((s) => s.name === column);
            const isFormer = former.includes(column);
            const color = columnColor(column, profile.subjects);
            return (
              <BentoCard
                key={column} id={`col-${i}`} aria-label={TITLES[column] ?? column}
                onDragOver={(e) => { if (!isFormer) { e.preventDefault(); setOver(column); } }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => drop(e, column)}
                className={cn(
                  "relative flex h-[30rem] scroll-mt-20 flex-col gap-3 overflow-hidden p-4 md:scroll-mt-8",
                  over === column && "border-emerald-brand bg-mint",
                )}
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
                <div className="flex h-7 items-center gap-2">
                  <Dot color={color} />
                  <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{TITLES[column] ?? column}</h2>
                  {subject && <LevelTag level={subject.level} />}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
                    {rows.filter((t) => !t.completed).length} open
                  </span>
                </div>
                <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto rounded-2xl bg-muted/70 p-2">
                  {rows.length ? (
                    <ul className="grid gap-1.5">
                      <AnimatePresence initial={false}>{rows.map((t) => <TaskCard key={t.id} todo={t} draggable compact />)}</AnimatePresence>
                    </ul>
                  ) : (
                    <p className="grid h-full place-items-center text-sm text-muted-foreground">
                      {tag === ALL && show === "All" ? "No tasks yet" : "No matching tasks"}
                    </p>
                  )}
                </div>
                {isFormer ? <p className="text-xs text-muted-foreground">No longer one of your subjects. Move or finish these tasks.</p> : <AddTask column={column} />}
              </BentoCard>
            );
          })}
        </Bento>
      </LayoutGroup>
    </>
  );
}
