"use client";

import { MotionConfig, motion } from "framer-motion";
import {
  BookOpen, Calculator, CalendarDays, FlaskConical, LayoutDashboard, Link2, ListChecks, LogOut, Menu, RefreshCw, Settings2, SquareCheckBig,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import logo from "@/public/logo.png";
import { useData } from "./data-provider";

const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/todos", label: "To-Do Board", short: "To-Do", icon: SquareCheckBig },
  { href: "/ia", label: "Internal Assessments", short: "IAs", icon: FlaskConical },
  { href: "/syllabus", label: "Exam Syllabus", short: "Syllabus", icon: ListChecks },
  { href: "/calendar", label: "Calendar", short: "Calendar", icon: CalendarDays },
  { href: "/guides", label: "Syllabus Guides", short: "Guides", icon: BookOpen },
  { href: "/links", label: "Links & Logistics", short: "Links", icon: Link2 },
  { href: "/grades", label: "Grade Calculator", short: "Grades", icon: Calculator },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <Image src={logo} alt="" width={44} height={44} priority className="rounded-xl" />
      IBOS
    </span>
  );
}

function NavItems({ scope, onNavigate }: { scope: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useData();

  async function logout() {
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) return toast.error(error.message);
    router.replace("/login");
    router.refresh();
  }

  const row = "relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors";
  return (
    <>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
              className={cn(row, active ? "text-white" : "text-muted-foreground hover:bg-mint hover:text-forest")}
            >
              {active && <motion.span layoutId={`nav-${scope}`} className="hero absolute inset-0 rounded-2xl" />}
              <Icon className="relative size-4.5" /><span className="relative">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 pt-6">
        <div className="mb-2 rounded-2xl bg-mint p-4">
          <p className="truncate text-sm font-semibold text-forest">{profile.full_name || "IB student"}</p>
          <p className="text-xs text-forest/80">Target: {profile.target_points} points</p>
        </div>
        <Link href="/onboarding" onClick={onNavigate} className={cn(row, "text-muted-foreground hover:bg-mint hover:text-forest")}>
          <Settings2 className="size-4.5" /> Edit subjects
        </Link>
        <button type="button" onClick={logout} className={cn(row, "text-muted-foreground hover:bg-mint hover:text-forest")}>
          <LogOut className="size-4.5" /> Log out
        </button>
      </div>
    </>
  );
}

export function PageSkeleton() {
  return (
    <div aria-label="Loading" role="status" className="mx-auto grid max-w-[1500px] animate-pulse gap-4 md:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-32 rounded-3xl border bg-card" />)}
      <div className="h-80 rounded-3xl border bg-card md:col-span-4" />
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { loading, error, reload } = useData();

  return (
    <MotionConfig reducedMotion="user">
      <aside className="fixed inset-y-4 left-4 hidden w-60 flex-col overflow-y-auto rounded-3xl border bg-card p-4 md:flex">
        <div className="mb-6 px-1"><Logo /></div>
        <NavItems scope="desktop" />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
        <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></Button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="overflow-y-auto p-4">
          <SheetTitle className="mb-2"><Logo /></SheetTitle>
          <NavItems scope="drawer" onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="min-w-0 px-4 pt-5 pb-28 md:ml-64 md:px-8 md:pt-8 md:pb-8">
        {error ? (
          <div className="mx-auto mt-16 max-w-md rounded-3xl border bg-card p-6 text-center">
            <h1 className="text-lg font-semibold">Your planner couldn&apos;t load</h1>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <Button className="mt-4" onClick={reload}><RefreshCw /> Try again</Button>
          </div>
        ) : loading ? (
          <PageSkeleton />
        ) : (
          <motion.div
            key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
            className="mx-auto max-w-[1500px]"
          >
            {children}
          </motion.div>
        )}
      </main>

      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-between rounded-3xl border bg-card p-1.5 shadow-lg md:hidden"
      >
        {NAV.slice(0, 5).map(({ href, short, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href} href={href} aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[10px] font-medium", active ? "text-white" : "text-muted-foreground")}
            >
              {active && <motion.span layoutId="nav-mobile" className="hero absolute inset-0 rounded-2xl" />}
              <Icon className="relative size-5" /><span className="relative">{short}</span>
            </Link>
          );
        })}
      </nav>
    </MotionConfig>
  );
}
