"use client";

import { motion } from "framer-motion";
import { Pause, Play, RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clock } from "@/lib/format";
import { useData } from "./data-provider";
import { Topo } from "./topo";
import { Picker } from "./ui";

interface TimerState {
  subject: string;
  banked: number; // seconds from finished runs
  startedAt: number | null; // epoch ms of the current run
}

/** Stored as timestamps, so it keeps counting across navigation and reloads. */
function load(key: string, subjects: string[]): TimerState {
  const fresh = { subject: subjects[0], banked: 0, startedAt: null };
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null") as TimerState | null;
    if (!raw || !Number.isFinite(raw.banked)) return fresh;
    return { ...fresh, ...raw, subject: subjects.includes(raw.subject) ? raw.subject : subjects[0] };
  } catch {
    return fresh;
  }
}

const elapsedOf = (t: TimerState, now: number) => t.banked + (t.startedAt ? Math.max(0, (now - t.startedAt) / 1000) : 0);

export function StudyTimer() {
  const { profile, add } = useData();
  const subjects = [...profile.subjects.map((s) => s.name), "EE", "TOK"];
  const key = `study-timer:${profile.user_id}`;
  // Only mounts after client data loads, so localStorage is available.
  const [timer, setTimer] = useState(() => load(key, subjects));
  const [now, setNow] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);
  const running = timer.startedAt !== null;
  const elapsed = elapsedOf(timer, now);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  function update(next: TimerState) {
    setTimer(next);
    setNow(Date.now());
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode */ }
  }

  const toggle = () => {
    const t = Date.now();
    update(running ? { ...timer, banked: elapsedOf(timer, t), startedAt: null } : { ...timer, startedAt: t });
  };

  async function save() {
    const seconds = Math.floor(elapsedOf(timer, Date.now()));
    if (seconds < 1) return;
    const paused = { ...timer, banked: seconds, startedAt: null };
    update(paused);
    setSaving(true);
    const ok = await add("study_sessions", {
      subject_name: timer.subject, duration_seconds: seconds, logged_at: new Date().toISOString(),
    });
    setSaving(false);
    if (ok) {
      update({ ...paused, banked: 0 });
      toast.success(`Saved ${clock(seconds)} of ${timer.subject}`);
    }
  }

  return (
    <div className="relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-3xl p-5 hero xl:aspect-auto xl:h-full">
      <Topo className="absolute inset-0 size-full" />
      <div className="relative flex items-center justify-between gap-2">
        <h2 className="shrink-0 text-sm font-medium whitespace-nowrap text-white/80">Study timer</h2>
        <Picker
          label="Subject being studied" value={timer.subject} size="sm" align="end" onChange={(subject) => update({ ...timer, subject })}
          options={subjects.map((s) => ({ value: s, label: s }))}
          className="min-w-0 rounded-full border-white/20 bg-white/10 text-white [&_svg]:text-white"
        />
      </div>
      <div className="relative grid place-items-center">
        {running && (
          <motion.span
            aria-hidden className="absolute size-32 rounded-full bg-white/10"
            animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0.1, 0.5] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        <span role="timer" className="relative text-5xl font-semibold tracking-tight tabular-nums">{clock(elapsed)}</span>
        <span className="relative mt-1 text-xs text-white/70">{running ? `Studying ${timer.subject}` : elapsed >= 1 ? "Paused" : "Ready when you are"}</span>
      </div>
      <div className="relative grid grid-cols-[1fr_auto] gap-2">
        <Button onClick={toggle} disabled={saving} className="bg-white bg-none text-forest">
          {running ? <><Pause /> Pause</> : <><Play /> Start</>}
        </Button>
        <Button onClick={save} disabled={saving || elapsed < 1} className="order-last col-span-2 border-white/25 bg-white/10 bg-none"><Save /> Save Session</Button>
        <Button size="icon" aria-label="Reset timer" disabled={saving || elapsed < 1} onClick={() => update({ ...timer, banked: 0, startedAt: null })} className="border-white/25 bg-white/10 bg-none">
          <RotateCcw />
        </Button>
      </div>
    </div>
  );
}
