"use client";

import { AnimatePresence } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Clock, GraduationCap, Hourglass } from "lucide-react";
import Link from "next/link";
import { useData } from "@/components/app/data-provider";
import { StudyChart } from "@/components/app/study-chart";
import { StudyTimer } from "@/components/app/study-timer";
import { TaskCard, byPriority } from "@/components/app/tasks";
import { Topo } from "@/components/app/topo";
import { Bento, BentoCard, Dot, Empty, HatchedProgress, PageHeader } from "@/components/app/ui";
import { useSyllabus } from "@/components/app/use-syllabus";
import { allDeadlines } from "@/lib/deadlines";
import { daysUntil, hours, relativeDay, shortDate, ymd } from "@/lib/format";

function Stat({ title, value, note, icon: Icon, href, hero, children }: {
  title: string; value: React.ReactNode; note: string; icon: typeof Clock; href?: string; hero?: boolean; children?: React.ReactNode;
}) {
  return (
    <BentoCard hero={hero} className="relative overflow-hidden">
      {hero && <Topo className="absolute inset-0 size-full" />}
      <div className="relative flex items-center justify-between">
        <h2 className="text-sm font-medium">{title}</h2>
        {href ? (
          <Link href={href} aria-label={`Open ${title}`} className="grid size-9 place-items-center rounded-full border text-forest hover:bg-mint"><ArrowUpRight className="size-4" /></Link>
        ) : <Icon className="size-5 opacity-70" />}
      </div>
      <p className="relative mt-3 text-4xl font-semibold tracking-tight">{value}</p>
      {children}
      <p className={`relative mt-2 text-xs ${hero ? "text-white/75" : "text-muted-foreground"}`}>{note}</p>
    </BentoCard>
  );
}

export default function HomePage() {
  const { profile, todos, internal_assessments, exams, study_sessions } = useData();
  const { mastery, forSubject } = useSyllabus();

  const total = study_sessions.reduce((n, s) => n + s.duration_seconds, 0);
  const today = ymd(new Date());
  const todaySeconds = study_sessions.filter((s) => ymd(new Date(s.logged_at)) === today).reduce((n, s) => n + s.duration_seconds, 0);
  const completed = todos.filter((t) => t.completed).length;
  const deadlines = allDeadlines(profile, todos, internal_assessments, exams);
  const upcoming = deadlines.filter((d) => d.kind !== "Task" && !d.done && daysUntil(d.date) >= 0);
  const next = upcoming[0];

  const open = todos.filter((t) => !t.completed).sort(byPriority);
  const due = open.filter((t) => t.due_date && daysUntil(t.due_date) <= 0);
  const priority = (due.length ? due : open).slice(0, 5);
  const first = profile.full_name.split(" ")[0];

  return (
    <>
      <PageHeader title={first ? `Hi, ${first}` : "Dashboard"} subtitle={`Working toward ${profile.target_points} points.`} />
      <Bento className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <Stat hero title="Total study hours" icon={Clock} value={`${hours(total)} h`} note={`${hours(todaySeconds)} h today`} />
        <Stat title="Completed tasks" icon={CheckCircle2} href="/todos" value={completed} note={`${open.length} still open`} />
        <Stat title="Upcoming deadlines" icon={Hourglass} href="/calendar" value={upcoming.length} note={next ? `Next: ${next.title}, ${relativeDay(next.date)}` : "No exams or IA deadlines set"} />
        <Stat title="Syllabus mastery" icon={GraduationCap} href="/syllabus" value={`${mastery.percent}%`} note={`${mastery.done} of ${mastery.tested} syllabus points revised`}>
          <HatchedProgress className="mt-2" label="Syllabus mastery" value={mastery.percent} />
        </Stat>

        <div className="grid gap-4 sm:col-span-2 xl:col-span-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <BentoCard><StudyChart /></BentoCard>
          <BentoCard className="border-0 bg-transparent p-0"><div className="mx-auto max-w-sm xl:h-full xl:max-w-none"><StudyTimer /></div></BentoCard>
        </div>

        <BentoCard className="sm:col-span-2">
          <h2 className="font-semibold">{due.length ? "Today's priority tasks" : "Next tasks"}</h2>
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
            <AnimatePresence initial={false}>{priority.map((t) => <TaskCard key={t.id} todo={t} showColumn />)}</AnimatePresence>
          </ul>
          {!priority.length && <Empty>All clear. <Link href="/todos" className="text-forest underline">Add a task</Link></Empty>}
        </BentoCard>

        <BentoCard className="sm:col-span-2">
          <h2 className="font-semibold">Next exams and deadlines</h2>
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
            {upcoming.slice(0, 4).map((d) => (
              <li key={d.id} className="min-w-0 rounded-2xl border p-3">
                <div className="flex items-start gap-3">
                  <Dot color={d.color} className="mt-1.5" />
                  <span className="min-w-0 flex-1 text-sm font-medium break-words">{d.title}</span>
                  <span className="mt-0.5 text-xs whitespace-nowrap text-muted-foreground">{shortDate(d.date)} · {daysUntil(d.date)} d</span>
                </div>
                {d.exam && forSubject(d.exam.id, d.exam.subject).tested > 0 && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <HatchedProgress className="h-2 flex-1" label={`Ready for ${d.title}`} value={forSubject(d.exam.id, d.exam.subject).percent} />
                    {forSubject(d.exam.id, d.exam.subject).percent}% ready
                  </div>
                )}
              </li>
            ))}
          </ul>
          {!upcoming.length && <Empty>Nothing scheduled. <Link href="/syllabus" className="text-forest underline">Add an exam</Link></Empty>}
        </BentoCard>
      </Bento>
    </>
  );
}
