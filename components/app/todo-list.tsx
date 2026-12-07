"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { daysUntil, relativeDay } from "@/lib/format";
import { columnColor, columnTitle } from "@/lib/subjects";
import type { Todo } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useData } from "./data-provider";
import { EditTask } from "./tasks";
import { BentoCard, Dot, LevelTag, Tag } from "./ui";

function Row({ todo }: { todo: Todo }) {
  const { patch, profile } = useData();
  const [editing, setEditing] = useState(false);
  const subject = profile.subjects.find((s) => s.name === todo.column_name);
  const overdue = !todo.completed && todo.due_date !== null && daysUntil(todo.due_date) < 0;

  return (
    <motion.li
      layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className={cn(
        "group grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-1.5 border-b px-4 py-3 last:border-0",
        "md:grid-cols-[auto_minmax(0,1fr)_14rem_10rem_7rem_auto] md:items-center",
        todo.completed && "bg-muted/40",
      )}
    >
      <Checkbox
        aria-label={`Mark "${todo.title}" ${todo.completed ? "not done" : "done"}`} className="mt-0.5 md:mt-0"
        checked={todo.completed} onCheckedChange={(v) => void patch("todos", todo.id, { completed: v })}
      />
      <p className={cn("min-w-0 text-sm break-words", todo.completed && "text-muted-foreground line-through")}>{todo.title}</p>
      <Button variant="ghost" size="icon-xs" aria-label={`Edit "${todo.title}"`} onClick={() => setEditing(true)}
        className="text-muted-foreground md:order-last">
        <Pencil />
      </Button>

      {/* On phones these wrap under the title; on desktop they're columns. */}
      <div className="col-start-2 flex flex-wrap items-center gap-1.5 md:contents">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium md:text-sm">
          <Dot color={columnColor(todo.column_name, profile.subjects)} className="size-2" />
          <span className="truncate">{columnTitle(todo.column_name)}</span>
          {subject && <LevelTag level={subject.level} />}
        </span>
        <span className="min-w-0">{todo.ia_tag ? <Tag>{todo.ia_tag}</Tag> : <span className="hidden text-xs text-muted-foreground md:inline">—</span>}</span>
        <span className="min-w-0">
          {todo.due_date ? (
            <Tag className={overdue ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}>
              <CalendarClock className="size-3" />{relativeDay(todo.due_date)}
            </Tag>
          ) : <span className="hidden text-xs text-muted-foreground md:inline">No date</span>}
        </span>
      </div>
      {editing && <EditTask todo={todo} onClose={() => setEditing(false)} />}
    </motion.li>
  );
}

/** Every task in one list, with its subject, IA tag and due date. */
export function TodoList({ todos, empty }: { todos: Todo[]; empty: string }) {
  return (
    <BentoCard className="overflow-hidden p-0">
      <div className="hidden grid-cols-[auto_minmax(0,1fr)_14rem_10rem_7rem_auto] gap-x-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
        <span className="w-5" /><span>Task</span><span>Subject</span><span>IA tag</span><span>Due</span><span className="w-6" />
      </div>
      {todos.length ? (
        <ul>
          <AnimatePresence initial={false}>{todos.map((t) => <Row key={t.id} todo={t} />)}</AnimatePresence>
        </ul>
      ) : (
        <p className="p-10 text-center text-sm text-muted-foreground">{empty}</p>
      )}
    </BentoCard>
  );
}
