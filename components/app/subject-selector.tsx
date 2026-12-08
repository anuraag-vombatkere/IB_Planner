"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft, Check, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GROUPS, SUBJECTS, missingGroups, sortSubjects, subjectInfo, validateSelection, workspaces } from "@/lib/subjects";
import type { ChosenSubject, Level } from "@/lib/types";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { Logo } from "./shell";
import { Bento, BentoCard } from "./ui";

const STARTER_LINKS = [
  { title: "ManageBac", url: "https://www.managebac.com/" },
  { title: "IB Candidates Portal", url: "https://candidates.ibo.org/" },
  { title: "Turnitin", url: "https://www.turnitin.com/" },
];

export function SubjectSelector({ userId, fullName, target, initial, editing }: {
  userId: string; fullName: string; target: number; initial: ChosenSubject[]; editing: boolean;
}) {
  const [chosen, setChosen] = useState(initial);
  const [name, setName] = useState(fullName);
  const [points, setPoints] = useState(String(target));
  const [busy, setBusy] = useState(false);

  const problem = validateSelection(chosen);
  const missing = missingGroups(chosen);
  const count = (level: Level) => chosen.filter((x) => x.level === level).length;
  // 3 HL + 3 SL by default; a fourth HL takes the place of an SL.
  const slots = (level: Level) => {
    const hl = count("HL") >= 4 ? 4 : 3;
    return level === "HL" ? hl : 6 - hl;
  };
  const key = (list: ChosenSubject[]) => list.map((x) => `${x.id}:${x.level}`).sort().join();
  const changed = name !== fullName || points !== String(target) || key(chosen) !== key(initial);

  function toggle(id: string, level: Level) {
    const current = chosen.find((x) => x.id === id);
    const rest = chosen.filter((x) => x.id !== id);
    if (current?.level === level) return setChosen(rest);
    const max = level === "HL" ? 4 : 3;
    if (rest.filter((x) => x.level === level).length >= max)
      return toast.info(`You can take at most ${max} ${level} subjects. Remove one first.`);
    if (rest.length >= 6)
      return toast.info("You already have six subjects. Remove one first.");
    const info = subjectInfo(id)!;
    if (info.group === 5 && rest.some((x) => subjectInfo(x.id)?.group === 5))
      return toast.info("Only one Mathematics course can be taken.");
    setChosen([...rest, { id, name: info.name, level }]);
  }

  async function save() {
    const target_points = Number(points);
    if (!Number.isInteger(target_points) || target_points < 24 || target_points > 45)
      return toast.error("Target points must be between 24 and 45.");
    setBusy(true);
    const subjects = sortSubjects(chosen);
    const supabase = createClient();
    try {
      // Workspaces first, so onboarding is only marked complete once they exist.
      const ias = await supabase.from("internal_assessments").upsert(
        workspaces(subjects).map((w) => ({ user_id: userId, subject_name: w.subject, ia_tag: w.tag })),
        { onConflict: "user_id,ia_tag", ignoreDuplicates: true },
      );
      if (ias.error) throw ias.error;

      if (!editing) {
        const existing = await supabase.from("important_links").select("id").eq("category", "link").limit(1);
        if (existing.error) throw existing.error;
        if (!existing.data.length) {
          const links = await supabase.from("important_links").insert(
            STARTER_LINKS.map((l) => ({ ...l, user_id: userId, category: "link", notes: "" })),
          );
          if (links.error) throw links.error;
        }
      }

      const { error } = await supabase.from("profiles").upsert(
        { user_id: userId, full_name: name.trim(), target_points, subjects, onboarding_complete: true },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      // Full load so every server layout picks up the new subjects.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (e) {
      toast.error("Couldn't save your subjects", { description: (e as { message?: string }).message });
      setBusy(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-6xl p-4 pb-64 md:p-8 md:pb-48">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          {editing && (
            <Link href="/" className={buttonVariants({ variant: "ghost" })}><ArrowLeft /> Back</Link>
          )}
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">{editing ? "My profile" : "Choose your six subjects"}</h1>
        <p className="mt-1 text-muted-foreground">
          Pick 3 at Higher Level (HL) and 3 at Standard Level (SL), or 4 HL and 2 SL. Your syllabus, IAs and task board are built from this.
          {editing && " Tasks and IAs from subjects you remove are kept."}
        </p>
        <div className="mt-5 grid max-w-md grid-cols-[1fr_8rem] gap-3">
          <div className="grid gap-1.5"><Label htmlFor="name">Your name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="target">Target / 45</Label><Input id="target" type="number" min={24} max={45} value={points} onChange={(e) => setPoints(e.target.value)} /></div>
        </div>

        <Bento className="mt-6 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(GROUPS).map(([g, label]) => (
            <BentoCard key={g}>
              <h2 className="text-sm font-semibold"><span className="text-emerald-brand">Group {g}</span> · {label}</h2>
              <ul className="mt-3 grid gap-1">
                {SUBJECTS.filter((x) => x.group === Number(g)).map((x) => {
                  const picked = chosen.find((c) => c.id === x.id);
                  return (
                    <li key={x.id} className={cn("flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-sm", picked && "bg-mint font-medium text-forest")}>
                      <span className="flex items-center gap-1.5">{picked && <Check className="size-4 shrink-0" />}{x.name}</span>
                      <span className="flex gap-1">
                        {x.levels.map((level) => (
                          <button
                            key={level} type="button" aria-pressed={picked?.level === level} aria-label={`${x.name} ${level}`}
                            onClick={() => toggle(x.id, level)}
                            className={cn(
                              "h-8 w-10 rounded-lg border text-xs font-semibold transition-colors",
                              picked?.level === level ? "hero border-transparent" : "bg-white text-muted-foreground hover:border-emerald-brand hover:text-forest",
                            )}
                          >
                            {level}
                          </button>
                        ))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </BentoCard>
          ))}
        </Bento>

        {editing && <DeleteAccount />}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center">
          <div className="grid flex-1 gap-2">
            {(["HL", "SL"] as const).map((level) => (
              <div key={level} className="flex flex-wrap items-center gap-1.5">
                <span className="w-14 text-xs font-semibold text-muted-foreground">{level} {count(level)}/{slots(level)}</span>
                <AnimatePresence mode="popLayout">
                  {chosen.filter((x) => x.level === level).map((x) => (
                    <motion.button
                      layout key={x.id} type="button" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                      aria-label={`Remove ${x.name}`} onClick={() => toggle(x.id, level)}
                      className="flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-medium text-forest"
                    >
                      {x.name}<X className="size-3" />
                    </motion.button>
                  ))}
                </AnimatePresence>
                {Array.from({ length: Math.max(0, slots(level) - count(level)) }, (_, i) => <span key={i} className="hatched h-6 w-16 rounded-full" />)}
              </div>
            ))}
            {!problem && missing.length > 0 && (
              <p className="text-xs text-muted-foreground">
                No subject from group {missing.join(", ")}. Most diplomas need one, so check with your coordinator.
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {editing && !changed ? (
              <Link href="/" className={buttonVariants({ size: "lg" })}><ArrowLeft /> Back</Link>
            ) : (
              <>
                {editing && <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>Cancel</Link>}
                <Button size="lg" disabled={Boolean(problem) || busy} title={problem ?? undefined} onClick={save}>
                  {busy ? "Saving…" : editing ? "Save changes" : "Build my planner"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

const CONFIRM = "DELETE";

/** Permanently removes the account and, through cascades, all of its data. */
function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (typed !== CONFIRM || busy) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_account");
    if (error) {
      setBusy(false);
      return toast.error(`Could not delete your account: ${error.message}`);
    }
    await supabase.auth.signOut({ scope: "local" });
    toast.success("Your account has been deleted");
    router.replace("/login");
    router.refresh();
  }

  return (
    <section className="mt-10 rounded-3xl border border-destructive/30 p-5">
      <h2 className="font-semibold text-destructive">Delete account</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Permanently delete your account and everything in it: tasks, IAs, exams, syllabus progress, study sessions, links and grades. This can&apos;t be undone.
      </p>
      <Button variant="destructive" className="mt-4" onClick={() => setOpen(true)}><Trash2 /> Delete my account</Button>
      <Dialog open={open} onOpenChange={(o) => { if (!busy) { setOpen(o); setTyped(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>All of your planner data will be erased straight away. This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <form onSubmit={confirm} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="confirm-delete">Type {CONFIRM} to confirm</Label>
              <Input id="confirm-delete" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => { setOpen(false); setTyped(""); }}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={typed !== CONFIRM || busy}>
                <Trash2 /> {busy ? "Deleting…" : "Delete account"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
