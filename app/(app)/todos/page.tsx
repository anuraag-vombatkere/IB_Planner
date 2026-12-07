"use client";

import { AnimatePresence, LayoutGroup } from "framer-motion";
import { ArrowUpDown, Check, ChevronLeft, ChevronRight, GripVertical, RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useData } from "@/components/app/data-provider";
import { AddTask, TaskCard, byPriority } from "@/components/app/tasks";
import { TodoList } from "@/components/app/todo-list";
import { Bento, BentoCard, Dot, LevelTag, PageHeader, Picker, Segmented } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { boardColumns, columnColor, columnTitle, tagsForColumn, workspaces } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const ALL = "All tags";
const SHOW = ["All", "Open", "Done"] as const;
const VIEWS = ["Board", "List"] as const;
type View = (typeof VIEWS)[number];

/** Column order is a per-device preference, kept in localStorage. */
const ORDER_EVENT = "board-order";
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(ORDER_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(ORDER_EVENT, onChange);
  };
}

function useColumnOrder(userId: string) {
  const key = `ib-planner:board-order:${userId}`;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const order = useMemo<string[]>(() => {
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((c): c is string => typeof c === "string") : [];
    } catch { return []; }
  }, [raw]);
  const save = useCallback((next: string[] | null) => {
    if (next) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event(ORDER_EVENT));
  }, [key]);
  return [order, save] as const;
}

/** Board or list, remembered per device like the column order. */
function useView(userId: string) {
  const key = `ib-planner:todo-view:${userId}`;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const view: View = raw === "List" ? "List" : "Board";
  const save = useCallback((next: View) => {
    localStorage.setItem(key, next);
    window.dispatchEvent(new Event(ORDER_EVENT));
  }, [key]);
  return [view, save] as const;
}

/** Saved order first, then any column it doesn't mention yet, in default order. */
const applyOrder = (columns: string[], order: string[]) =>
  [...order.filter((c) => columns.includes(c)), ...columns.filter((c) => !order.includes(c))];

export default function TodosPage() {
  const { profile, todos, patch } = useData();
  const [tag, setTag] = useState(ALL);
  const [show, setShow] = useState<(typeof SHOW)[number]>("All");
  const [over, setOver] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [order, saveOrder] = useColumnOrder(profile.user_id);
  const [view, setView] = useView(profile.user_id);

  const columns = boardColumns(profile.subjects);
  const former = [...new Set(todos.map((t) => t.column_name))].filter((c) => !columns.includes(c));
  const shown = applyOrder([...columns, ...former], order);
  const visible = todos
    .filter((t) => (tag === ALL || t.ia_tag === tag) && (show === "All" || t.completed === (show === "Done")))
    .sort(byPriority);

  function move(column: string, to: number) {
    const next = shown.filter((c) => c !== column);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, column);
    saveOrder(next);
  }

  function drop(e: React.DragEvent, column: string) {
    e.preventDefault();
    setOver(null);
    if (reordering) {
      if (dragging && dragging !== column) move(dragging, shown.indexOf(column));
      setDragging(null);
      return;
    }
    const todo = todos.find((t) => t.id === e.dataTransfer.getData("text/plain"));
    if (!todo || todo.column_name === column) return;
    // A tag only makes sense in its own column.
    const keep = todo.ia_tag && tagsForColumn(column, profile.subjects).includes(todo.ia_tag);
    void patch("todos", todo.id, { column_name: column, ia_tag: keep ? todo.ia_tag : null });
  }

  return (
    <>
      <PageHeader title={view === "List" ? "To-Do List" : "To-Do Board"} subtitle={reordering
        ? "Drag a card by its header, or use the arrows, to change the order."
        : "Tasks with an IA tag also show on that IA's page."}>
        {reordering ? (
          <>
            {order.length > 0 && (
              <Button variant="ghost" size="sm" className="rounded-full" onClick={() => saveOrder(null)}><RotateCcw /> Reset</Button>
            )}
            <Button size="sm" className="rounded-full" onClick={() => setReordering(false)}><Check /> Done</Button>
          </>
        ) : (
          <>
            <Segmented id="todo-view" label="View" value={view} onChange={setView} options={VIEWS} />
            <Segmented id="todo-show" label="Show" value={show} onChange={setShow} options={SHOW} />
            <Picker label="Filter by IA tag" value={tag} onChange={setTag} size="sm" className="rounded-full"
              options={[ALL, ...workspaces(profile.subjects).map((w) => w.tag)].map((v) => ({ value: v, label: v }))} />
            {view === "Board" && (
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => setReordering(true)}><ArrowUpDown /> Reorder</Button>
            )}
          </>
        )}
      </PageHeader>

      {view === "List" ? (
        <Bento className="pb-4">
          <TodoList todos={visible} empty={tag === ALL && show === "All" ? "No tasks yet. Switch to Board to add one." : "No matching tasks"} />
        </Bento>
      ) : (<>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:hidden">
        {shown.map((c) => (
          <button key={c} type="button" className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium"
            onClick={() => document.getElementById(`col-${shown.indexOf(c)}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <Dot color={columnColor(c, profile.subjects)} className="size-2" />{columnTitle(c)}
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
            const title = columnTitle(column);
            return (
              <BentoCard
                key={column} id={`col-${i}`} aria-label={title} layout
                onDragOver={(e) => { if (reordering || !isFormer) { e.preventDefault(); setOver(column); } }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => drop(e, column)}
                className={cn(
                  "relative flex h-[21rem] scroll-mt-20 flex-col gap-3 overflow-hidden p-4 md:scroll-mt-8",
                  over === column && dragging !== column && "border-emerald-brand bg-mint",
                  reordering && "ring-2 ring-emerald-brand/20",
                  dragging === column && "opacity-50",
                )}
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
                <div
                  draggable={reordering}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", column);
                    const card = e.currentTarget.closest("section");
                    if (card) e.dataTransfer.setDragImage(card, 24, 24);
                    setDragging(column);
                  }}
                  onDragEnd={() => { setDragging(null); setOver(null); }}
                  className={cn("flex h-7 items-center gap-2", reordering && "cursor-grab active:cursor-grabbing")}
                >
                  {reordering ? <GripVertical aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : <Dot color={color} />}
                  <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
                  {subject && <LevelTag level={subject.level} />}
                  {reordering ? (
                    <div className="flex">
                      <Button variant="ghost" size="icon-xs" aria-label={`Move ${title} earlier`} disabled={i === 0} onClick={() => move(column, i - 1)}><ChevronLeft /></Button>
                      <Button variant="ghost" size="icon-xs" aria-label={`Move ${title} later`} disabled={i === shown.length - 1} onClick={() => move(column, i + 1)}><ChevronRight /></Button>
                    </div>
                  ) : (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
                      {rows.filter((t) => !t.completed).length} open
                    </span>
                  )}
                </div>
                <div className={cn("thin-scrollbar min-h-0 flex-1 overflow-y-auto rounded-2xl bg-muted/70 p-2", reordering && "pointer-events-none opacity-60")} inert={reordering}>
                  {rows.length ? (
                    <ul className="grid gap-1.5">
                      <AnimatePresence initial={false}>{rows.map((t) => <TaskCard key={t.id} todo={t} draggable={!reordering} compact />)}</AnimatePresence>
                    </ul>
                  ) : (
                    <p className="grid h-full place-items-center text-sm text-muted-foreground">
                      {tag === ALL && show === "All" ? "No tasks yet" : "No matching tasks"}
                    </p>
                  )}
                </div>
                <div className={cn(reordering && "pointer-events-none opacity-60")} inert={reordering}>
                  {isFormer ? <p className="text-xs text-muted-foreground">No longer one of your subjects. Move or finish these tasks.</p> : <AddTask column={column} />}
                </div>
              </BentoCard>
            );
          })}
        </Bento>
      </LayoutGroup>
      </>)}
    </>
  );
}
