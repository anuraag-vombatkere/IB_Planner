"use client";

import { motion } from "framer-motion";
import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { daysUntil, relativeDay } from "@/lib/format";
import { boardColumns, columnTitle, tagsForColumn } from "@/lib/subjects";
import type { Todo } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "./data-provider";
import { Picker, Tag } from "./ui";

const NO_TAG = "none";
const tagOptions = (tags: string[]) => [{ value: NO_TAG, label: "No IA tag" }, ...tags.map((t) => ({ value: t, label: t }))];

/** Unfinished first, then soonest due, then oldest. */
export const byPriority = (a: Todo, b: Todo) =>
  Number(a.completed) - Number(b.completed) ||
  (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") ||
  a.created_at.localeCompare(b.created_at);

/**
 * Adds a task to a column. With `fixedTag` (IA pages) the tag is implied;
 * otherwise the student can pick one of that column's tags.
 */
export function AddTask({ column, fixedTag }: { column: string; fixedTag?: string }) {
  const { add, profile } = useData();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [tag, setTag] = useState(NO_TAG);
  const [busy, setBusy] = useState(false);
  const tags = fixedTag ? [] : tagsForColumn(column, profile.subjects);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    const ok = await add("todos", {
      title: title.trim(), due_date: due || null, column_name: column, completed: false,
      ia_tag: fixedTag ?? (tag === NO_TAG ? null : tag),
    });
    setBusy(false);
    if (ok) { setTitle(""); setDue(""); }
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <div className="flex gap-2">
        <Input aria-label={`New task in ${fixedTag ?? column}`} placeholder="Add a task" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" size="icon" aria-label="Add task" disabled={!title.trim() || busy}><Plus /></Button>
      </div>
      {title && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex flex-wrap gap-2">
          <Input aria-label="Due date" type="date" value={due} onChange={(e) => setDue(e.target.value)} className="w-auto flex-1" />
          {tags.length > 0 && <Picker label="IA tag" value={tag} onChange={setTag} options={tagOptions(tags)} className="flex-1" />}
        </motion.div>
      )}
    </form>
  );
}

export function EditTask({ todo, onClose }: { todo: Todo; onClose: () => void }) {
  const { patch, remove, profile } = useData();
  const [title, setTitle] = useState(todo.title);
  const [due, setDue] = useState(todo.due_date ?? "");
  const [column, setColumn] = useState(todo.column_name);
  const [tag, setTag] = useState(todo.ia_tag ?? NO_TAG);
  const columns = boardColumns(profile.subjects);
  const tags = tagsForColumn(column, profile.subjects);
  // keep showing a tag left over from a subject the student dropped
  if (column === todo.column_name && todo.ia_tag && !tags.includes(todo.ia_tag)) tags.push(todo.ia_tag);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    void patch("todos", todo.id, {
      title: title.trim(), due_date: due || null, column_name: column, ia_tag: tags.includes(tag) ? tag : null,
    });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription>Tagged tasks also appear on that IA&apos;s page.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="t-title">Title</Label><Input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="t-due">Due date</Label><Input id="t-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></div>
          <div className="grid gap-1.5">
            <Label>Column</Label>
            <Picker label="Column" value={column} className="w-full"
              onChange={setColumn}
              options={(columns.includes(column) ? columns : [...columns, column]).map((c) => ({ value: c, label: columnTitle(c) }))} />
          </div>
          {tags.length > 0 && (
            <div className="grid gap-1.5">
              <Label>IA tag</Label>
              <Picker label="IA tag" value={tags.includes(tag) ? tag : NO_TAG} onChange={setTag} options={tagOptions(tags)} className="w-full" />
            </div>
          )}
          <div className="flex justify-between gap-2">
            <Button type="button" variant="destructive" onClick={() => { void remove("todos", todo.id); onClose(); }}><Trash2 /> Delete</Button>
            <Button type="submit" disabled={!title.trim()}>Save task</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** `compact` is the slim row used inside To-Do Board columns. */
export function TaskCard({ todo, draggable, showColumn, compact }: { todo: Todo; draggable?: boolean; showColumn?: boolean; compact?: boolean }) {
  const { patch } = useData();
  const [editing, setEditing] = useState(false);
  const overdue = !todo.completed && todo.due_date !== null && daysUntil(todo.due_date) < 0;

  return (
    <motion.li
      layout layoutId={draggable ? todo.id : undefined}
      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
      className="list-none"
    >
      <div
        draggable={draggable}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", todo.id); e.dataTransfer.effectAllowed = "move"; }}
        className={cn(
          "group flex items-start gap-3 bg-white",
          compact ? "rounded-xl px-3 py-2.5 shadow-xs ring-1 ring-black/[0.04] transition-shadow hover:shadow-sm" : "rounded-2xl border p-3",
          draggable && "md:cursor-grab",
          todo.completed && (compact ? "opacity-60" : "bg-muted/60"),
        )}
      >
        <Checkbox
          aria-label={`Mark "${todo.title}" ${todo.completed ? "not done" : "done"}`} className="mt-0.5"
          checked={todo.completed} onCheckedChange={(v) => void patch("todos", todo.id, { completed: v })}
        />
        <div className="min-w-0 flex-1">
          <p title={compact ? todo.title : undefined}
            className={cn("text-sm break-words", compact && "line-clamp-2", todo.completed && "text-muted-foreground line-through")}>{todo.title}</p>
          {(todo.due_date || todo.ia_tag || showColumn) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {todo.ia_tag && <Tag>{todo.ia_tag}</Tag>}
              {showColumn && !todo.ia_tag && <Tag>{columnTitle(todo.column_name)}</Tag>}
              {todo.due_date && (
                <Tag className={overdue ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}>
                  <CalendarClock className="size-3" />{relativeDay(todo.due_date)}
                </Tag>
              )}
            </div>
          )}
        </div>
        <Button variant="ghost" size="icon-xs" aria-label={`Edit "${todo.title}"`} onClick={() => setEditing(true)}
          className={cn("text-muted-foreground", compact && "md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100")}>
          <Pencil />
        </Button>
      </div>
      {editing && <EditTask todo={todo} onClose={() => setEditing(false)} />}
    </motion.li>
  );
}
