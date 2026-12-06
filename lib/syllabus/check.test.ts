import assert from "node:assert";
import test from "node:test";
import { SUBJECTS } from "../subjects";
import { hasOutline, leaves, syllabusFor } from "./index";

test("ids are unique and SL never shows HL-only content", () => {
  for (const s of SUBJECTS.filter((x) => hasOutline(x.id)))
    for (const level of s.levels) {
      const t = syllabusFor({ id: s.id, name: s.name, level }, []);
      const ids = t.flatMap((x) => x.subtopics.length ? [x.id, ...leaves(x).map((l) => l.id)] : [x.id]);
      assert.equal(new Set(ids).size, ids.length, `${s.id}: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
      const other = level === "SL" ? "HL" : "SL";
      assert.ok(!t.some((x) => x.only === other || x.subtopics.some((y) => y.only === other)));
      assert.ok(t.length > 0);
    }
});
test("HL physics has more than SL", () => {
  const n = (level: "HL" | "SL") => syllabusFor({ id: "physics", name: "Physics", level }, []).flatMap(leaves).length;
  assert.equal(n("HL") - n("SL"), 12);
});
test("Lang & Lit keeps 2021 area ids and splits Paper 1 by level", () => {
  const ids = (level: "HL" | "SL") => syllabusFor({ id: "english-a-langlit", name: "English", level }, []).flatMap(leaves).map((l) => l.id);
  for (const level of ["HL", "SL"] as const) assert.ok(ids(level).includes("english-a-langlit/1-1"));
  assert.ok(ids("SL").includes("english-a-langlit/p1-a") && !ids("SL").includes("english-a-langlit/p1-b"));
  assert.ok(ids("HL").includes("english-a-langlit/p2-6") && !ids("SL").includes("english-a-langlit/p2-6"));
});
