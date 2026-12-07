"use client";

import { addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/app/data-provider";
import { Bento, BentoCard, Dot, Empty, PageHeader, Segmented, Tag } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { EXAM_COLOR, allDeadlines, type Deadline } from "@/lib/deadlines";
import { daysUntil, relativeDay, ymd } from "@/lib/format";
import { boardColumns, columnColor, columnTitle } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const VIEWS = ["Month", "Week"] as const;
const WEEK = { weekStartsOn: 1 } as const;

function Agenda({ items }: { items: Deadline[] }) {
  return (
    <ul className="mt-3 grid gap-2">
      {items.map((d) => (
        <li key={d.id} className="flex items-start gap-3 rounded-2xl border p-3">
          <Dot color={d.color} className="mt-1.5" />
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm font-medium break-words", d.done && "text-muted-foreground line-through")}>{d.title}</p>
            <p className="text-xs text-muted-foreground">{d.context} · {format(parseISO(d.date), "EEE d MMM")}</p>
          </div>
          <Tag className={daysUntil(d.date) < 0 ? "bg-destructive/10 text-destructive" : ""}>{relativeDay(d.date)}</Tag>
        </li>
      ))}
    </ul>
  );
}

export default function CalendarPage() {
  const { profile, todos, internal_assessments, exams } = useData();
  const [view, setView] = useState<(typeof VIEWS)[number]>("Month");
  const [cursor, setCursor] = useState(() => new Date());
  const [picked, setPicked] = useState<string | null>(null);

  const all = allDeadlines(profile, todos, internal_assessments, exams);
  const month = view === "Month";
  const days = eachDayOfInterval(month
    ? { start: startOfWeek(startOfMonth(cursor), WEEK), end: endOfWeek(endOfMonth(cursor), WEEK) }
    : { start: startOfWeek(cursor, WEEK), end: endOfWeek(cursor, WEEK) });
  const move = (n: number) => setCursor(month ? addMonths(cursor, n) : addWeeks(cursor, n));
  // Overdue open tasks stay in the agenda; past exams drop off.
  const agenda = picked
    ? all.filter((d) => d.date === picked)
    : all.filter((d) => !d.done && (daysUntil(d.date) >= 0 || d.kind !== "Exam")).slice(0, 12);

  return (
    <>
      <PageHeader title="Calendar" subtitle="Tasks, IA deadlines and exams in one place.">
        <Segmented id="cal-view" label="View" value={view} onChange={setView} options={VIEWS} />
      </PageHeader>
      <Bento className="xl:grid-cols-[1fr_22rem]">
        <BentoCard className="p-3 md:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{month ? format(cursor, "MMMM yyyy") : `Week of ${format(days[0], "d MMM yyyy")}`}</h2>
            <div className="flex gap-1">
              <Button variant="outline" size="icon-sm" aria-label="Previous" onClick={() => move(-1)}><ChevronLeft /></Button>
              <Button variant="outline" size="sm" onClick={() => { setCursor(new Date()); setPicked(null); }}>Today</Button>
              <Button variant="outline" size="icon-sm" aria-label="Next" onClick={() => move(1)}><ChevronRight /></Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground" aria-hidden>
            {days.slice(0, 7).map((d) => <span key={d.toISOString()}>{format(d, "EEEEEE")}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((d) => {
              const key = ymd(d);
              const items = all.filter((x) => x.date === key);
              const max = month ? 3 : 8;
              return (
                <button key={key} type="button" aria-pressed={picked === key} aria-label={`${format(d, "d MMMM")}, ${items.length} items`}
                  onClick={() => setPicked(picked === key ? null : key)}
                  className={cn(
                    "flex min-w-0 flex-col gap-1 rounded-xl border p-1 text-left align-top transition-colors hover:border-emerald-brand md:p-1.5",
                    month ? "min-h-14 md:min-h-24" : "min-h-32 md:min-h-80",
                    month && !isSameMonth(d, cursor) && "hatched opacity-50",
                    picked === key && "border-emerald-brand bg-mint",
                  )}>
                  <span className={cn("grid size-6 place-items-center rounded-full text-xs", isToday(d) && "hero font-semibold")}>{format(d, "d")}</span>
                  <span className="flex flex-wrap gap-0.5 md:hidden">{items.slice(0, 6).map((x) => <Dot key={x.id} color={x.color} className="size-1.5" />)}</span>
                  <span className="hidden w-full min-w-0 grid-cols-1 gap-1 md:grid">
                    {items.slice(0, max).map((x) => (
                      <span key={x.id} title={x.title} className={cn("flex min-w-0 items-center gap-1 overflow-hidden rounded-md bg-muted px-1.5 py-0.5 text-[11px]", x.kind === "Exam" && "hero", x.done && "line-through opacity-60")}>
                        {x.kind !== "Exam" && <Dot color={x.color} className="size-1.5" />}<span className="truncate">{x.title}</span>
                      </span>
                    ))}
                    {items.length > max && <span className="text-[11px] text-muted-foreground">+{items.length - max} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><Dot color={EXAM_COLOR} className="size-2" />Exams</li>
            {boardColumns(profile.subjects).map((c) => <li key={c} className="flex items-center gap-1.5"><Dot color={columnColor(c, profile.subjects)} className="size-2" />{columnTitle(c)}</li>)}
          </ul>
        </BentoCard>
        <BentoCard className="self-start">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{picked ? format(parseISO(picked), "EEEE d MMMM") : "Upcoming"}</h2>
            {picked && <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>Show all</Button>}
          </div>
          <Agenda items={agenda} />
          {!agenda.length && <Empty>Nothing due.</Empty>}
        </BentoCard>
      </Bento>
    </>
  );
}
