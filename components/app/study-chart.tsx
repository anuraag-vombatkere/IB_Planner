"use client";

import { eachDayOfInterval, endOfWeek, format, startOfWeek, subDays, subWeeks } from "date-fns";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { hours } from "@/lib/format";
import { useData } from "./data-provider";
import { Picker, Segmented } from "./ui";

const ALL = "Overall";
const RANGES = ["Daily", "Weekly"] as const;

export function StudyChart() {
  const { profile, study_sessions } = useData();
  const [range, setRange] = useState<(typeof RANGES)[number]>("Daily");
  const [subject, setSubject] = useState(ALL);

  const data = useMemo(() => {
    const today = new Date();
    const buckets = range === "Daily"
      ? eachDayOfInterval({ start: subDays(today, 13), end: today }).map((d) => ({ start: d, end: d, label: format(d, "d MMM") }))
      : Array.from({ length: 8 }, (_, i) => {
          const d = subWeeks(today, 7 - i);
          const start = startOfWeek(d, { weekStartsOn: 1 });
          return { start, end: endOfWeek(d, { weekStartsOn: 1 }), label: format(start, "d MMM") };
        });
    const rows = study_sessions
      .filter((s) => subject === ALL || s.subject_name === subject)
      .map((s) => ({ day: format(new Date(s.logged_at), "yyyy-MM-dd"), seconds: s.duration_seconds }));
    return buckets.map((b) => {
      const from = format(b.start, "yyyy-MM-dd"), to = format(b.end, "yyyy-MM-dd");
      const seconds = rows.reduce((sum, r) => (r.day >= from && r.day <= to ? sum + r.seconds : sum), 0);
      return { label: b.label, hours: Math.round((seconds / 3600) * 100) / 100 };
    });
  }, [study_sessions, subject, range]);

  // Daily: every other day, counted back from today so today is always labelled.
  const ticks = range === "Daily" ? data.filter((_, i) => (data.length - 1 - i) % 2 === 0).map((d) => d.label) : undefined;
  const total = hours(data.reduce((sum, d) => sum + d.hours * 3600, 0));
  const period = range === "Daily" ? "last 14 days" : "last 8 weeks";

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">Study hours</h2>
          <p className="text-sm text-muted-foreground">{total} h in the {period}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented id="chart-range" label="Time range" value={range} onChange={setRange} options={RANGES} />
          <Picker label="Subject filter" value={subject} onChange={setSubject} size="sm" className="rounded-full"
            options={[ALL, ...profile.subjects.map((s) => s.name), "EE", "TOK"].map((v) => ({ value: v, label: v }))} />
        </div>
      </div>
      <div className="mt-4 h-64 min-h-64 flex-1" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 24, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="#EBEBEB" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#637067" }} ticks={ticks} interval={0} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#637067" }} unit="h" allowDecimals domain={[0, (max: number) => Math.max(1, Math.ceil(max))]} />
            <Tooltip
              cursor={{ stroke: "#637067", strokeDasharray: "3 3" }}
              formatter={(v) => [`${v} h`, subject]}
              labelFormatter={(l) => (range === "Weekly" ? `Week of ${l}` : l)}
              contentStyle={{ borderRadius: 14, border: "1px solid #EBEBEB", fontSize: 13 }} itemStyle={{ color: "#16211a" }}
            />
            <Line type="monotone" dataKey="hours" stroke="#228B4E" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Study hours, {subject}, {period}</caption>
        <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{d.hours} hours</td></tr>)}</tbody>
      </table>
    </div>
  );
}
