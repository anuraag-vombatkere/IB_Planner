"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ymd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useData } from "./data-provider";
import { Empty } from "./ui";

interface DailyTodo { id: string; title: string; done: boolean }

const PREFIX = "daily-todos:";

/** Today's list lives in localStorage only, keyed by user and date, so it resets each day. */
function load(key: string): DailyTodo[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/** Drop lists from earlier days so storage doesn't grow forever. */
function prune(userPrefix: string, keep: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(userPrefix) && k !== keep) localStorage.removeItem(k);
    }
  } catch { /* private mode */ }
}

export function DailyTodos() {
  const { profile } = useData();
  const userPrefix = `${PREFIX}${profile.user_id}:`;
  const key = `${userPrefix}${ymd(new Date())}`;
  // Only mounts after client data loads, so localStorage is available.
  const [items, setItems] = useState(() => { prune(userPrefix, key); return load(key); });
  const [draft, setDraft] = useState("");

  function save(next: DailyTodo[]) {
    setItems(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode */ }
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    save([...items, { id: crypto.randomUUID(), title, done: false }]);
    setDraft("");
  }

  const left = items.filter((t) => !t.done).length;

  return (
    <>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Today&apos;s To-do List</h2>
        {items.length > 0 && <span className="text-xs text-muted-foreground">{left} of {items.length} left</span>}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Just for today. These won&apos;t be added to your main to-do list.</p>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add something for today…" aria-label="New to-do for today" />
        <Button type="submit" size="icon" aria-label="Add to-do" disabled={!draft.trim()}><Plus /></Button>
      </form>

      <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.li
              key={t.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className={cn("group flex min-w-0 items-start gap-3 rounded-2xl border p-3", t.done && "bg-muted/40")}
            >
              <Checkbox
                aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`} className="mt-0.5"
                checked={t.done} onCheckedChange={(v) => save(items.map((x) => (x.id === t.id ? { ...x, done: v === true } : x)))}
              />
              <span className={cn("min-w-0 flex-1 text-sm break-words", t.done && "text-muted-foreground line-through")}>{t.title}</span>
              <Button
                variant="ghost" size="icon-xs" aria-label={`Remove "${t.title}"`} className="text-muted-foreground"
                onClick={() => save(items.filter((x) => x.id !== t.id))}
              >
                <X />
              </Button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!items.length && <Empty className="mt-3">Nothing planned yet. Add a few things to get through today.</Empty>}
    </>
  );
}
