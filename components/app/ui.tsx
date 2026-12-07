"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Level } from "@/lib/types";
import { cn } from "@/lib/utils";

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 28 } },
};

/** Grid whose BentoCard children enter one after another. */
export function Bento({ className, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.06 } } }}
      className={cn("grid gap-4", className)}
      {...props}
    />
  );
}

export function BentoCard({ className, hero, ...props }: HTMLMotionProps<"section"> & { hero?: boolean }) {
  return (
    <motion.section
      variants={item}
      className={cn("min-w-0 rounded-3xl border p-5", hero ? "hero border-transparent" : "bg-card", className)}
      {...props}
    />
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Tag({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-xs font-medium whitespace-nowrap text-forest", className)}
      {...props}
    />
  );
}

export function LevelTag({ level }: { level: Level }) {
  return <Tag className={level === "HL" ? "bg-forest text-white" : ""}>{level}</Tag>;
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-full", className)} style={{ background: color }} />;
}

/** Filled green bar; the remainder is hatched. */
export function HatchedProgress({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <div
      role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}
      className={cn("hatched h-3 overflow-hidden rounded-full", className)}
    >
      <motion.div
        className="h-full rounded-full bg-linear-to-r from-forest to-emerald-brand"
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
      />
    </div>
  );
}

export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground", className)}>{children}</p>;
}

export interface Option { value: string; label: string }

export function Picker({ value, onChange, options, label, className, size, align = "start" }: {
  value: string; onChange: (v: string) => void; options: Option[]; label: string; className?: string; size?: "sm" | "default";
  align?: "start" | "end";
}) {
  return (
    <Select value={value} items={options} onValueChange={(v) => v !== null && onChange(v)}>
      <SelectTrigger aria-label={label} className={className} size={size}><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align={align} className="w-auto min-w-(--anchor-width)">
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

/** Pill segmented control. */
export function Segmented<T extends string>({ value, onChange, options, label, id }: {
  value: T; onChange: (v: T) => void; options: readonly T[]; label: string; id: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-muted p-1">
      {options.map((o) => (
        <button
          key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}
          className={cn("relative rounded-full px-3 py-1 text-xs font-medium", o === value ? "text-white" : "text-muted-foreground")}
        >
          {o === value && <motion.span layoutId={id} className="hero absolute inset-0 rounded-full" />}
          <span className="relative">{o}</span>
        </button>
      ))}
    </div>
  );
}
