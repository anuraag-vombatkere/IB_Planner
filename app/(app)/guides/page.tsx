"use client";

import { AutosaveText } from "@/components/app/autosave";
import { useData } from "@/components/app/data-provider";
import { Bento, BentoCard, Dot, HatchedProgress, LevelTag, PageHeader } from "@/components/app/ui";
import { Label } from "@/components/ui/label";
import { weightsFor } from "@/lib/guides";
import { GROUPS, TOK_EE, columnColor, subjectInfo } from "@/lib/subjects";
import type { Level } from "@/lib/types";

function GuideCard({ id, name, level, column, group }: { id: string; name: string; level: Level | null; column: string; group: string }) {
  const { important_links, profile, add, patch } = useData();
  const category = `guide:${id}`;
  const saved = important_links.find((l) => l.category === category);
  const weights = weightsFor(id, level);

  const store = (changes: { notes: string }) =>
    saved ? patch("important_links", saved.id, changes) : add("important_links", { title: `${name} guide`, url: "", category, ...changes });

  return (
    <BentoCard className="flex flex-col">
      <div className="flex items-center gap-2">
        <Dot color={columnColor(column, profile.subjects)} />
        <h2 className="min-w-0 flex-1 truncate font-semibold">{name}</h2>
        {level && <LevelTag level={level} />}
      </div>
      <p className="text-xs text-muted-foreground">{group}</p>
      <div className="mt-4 grid gap-2">
        {weights?.map(([label, percent]) => (
          <div key={label} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-xs">
            <span>{label}</span><HatchedProgress label={`${label} weight`} value={percent} className="h-2" /><span className="text-right font-medium tabular-nums">{percent}%</span>
          </div>
        )) ?? <p className="text-xs text-muted-foreground">{id === "ee" ? "Marked out of one total, combined with TOK for up to 3 core points." : "Weighting not added yet. Check the official guide."}</p>}
      </div>
      <div className="mt-4">
        <Label htmlFor={`n-${id}`} className="mb-1.5 text-xs">Grade boundary notes</Label>
        <AutosaveText id={`n-${id}`} rows={2} placeholder="e.g. 7 = 70%+ in last year's paper" value={saved?.notes ?? ""} onSave={(notes) => store({ notes })} />
      </div>
    </BentoCard>
  );
}

export default function GuidesPage() {
  const { profile } = useData();
  return (
    <>
      <PageHeader title="Syllabus Guides" subtitle="Weightings for your levels, to confirm against your official guides." />
      <Bento className="sm:grid-cols-2 xl:grid-cols-4">
        {profile.subjects.map((s) => {
          const g = subjectInfo(s.id)?.group ?? 0;
          return <GuideCard key={s.id} id={s.id} name={s.name} level={s.level} column={s.name} group={`Group ${g} · ${GROUPS[g] ?? ""}`} />;
        })}
        <GuideCard id="ee" name="Extended Essay" level={null} column={TOK_EE} group="DP core" />
        <GuideCard id="tok" name="Theory of Knowledge" level={null} column={TOK_EE} group="DP core" />
      </Bento>
    </>
  );
}
