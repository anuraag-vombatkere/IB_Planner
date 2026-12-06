import { Logo } from "@/components/app/shell";
import { Topo } from "@/components/app/topo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh gap-4 p-4 md:grid-cols-2">
      <aside className="hero relative hidden flex-col justify-end overflow-hidden rounded-3xl p-10 md:flex">
        <Topo className="absolute inset-0 size-full" />
        <h2 className="relative max-w-md text-4xl leading-tight font-semibold tracking-tight">Six subjects, one calm plan.</h2>
        <p className="relative mt-3 max-w-md text-white/75">Tasks, IAs, revision and exams, matched to the subjects and levels you take.</p>
      </aside>
      <main className="flex flex-col rounded-3xl border bg-card p-6 md:p-10">
        <Logo />
        <div className="m-auto w-full max-w-sm py-8">{children}</div>
      </main>
    </div>
  );
}
