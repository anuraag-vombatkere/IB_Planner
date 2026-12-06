import { differenceInCalendarDays, format, parseISO } from "date-fns";

/** Local calendar date as YYYY-MM-DD, matching Postgres `date`. */
export const ymd = (d: Date) => format(d, "yyyy-MM-dd");
export const daysUntil = (date: string) => differenceInCalendarDays(parseISO(date), new Date());
export const shortDate = (date: string) => format(parseISO(date), "d MMM");

export function relativeDay(date: string) {
  const n = daysUntil(date);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n < 0) return `${-n}d overdue`;
  return n < 7 ? `in ${n} days` : shortDate(date);
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

export const hours = (seconds: number) => Math.round((seconds / 3600) * 10) / 10;

/** Returns a safe http(s) URL, or null. Blocks javascript: and similar. */
export function safeUrl(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}
