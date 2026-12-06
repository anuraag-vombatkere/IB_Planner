import assert from "node:assert";
import test from "node:test";
import { CRITERIA, STEPS, consolidate, criteriaFor, examResult, parseMark, parseThresholds, predict, toPoints, type Paper, type ReportStep } from "./grades";

const paper = (mark: string, weight = ""): Paper => ({ id: mark, label: "P", mark, weight });
const report = (key: string) => STEPS.find((s): s is ReportStep => s.key === key)!;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("parses marks like 32/40", () => {
  assert.deepEqual(parseMark(" 32 / 40 "), { score: 32, max: 40 });
  assert.deepEqual(parseMark("12.5/20"), { score: 12.5, max: 20 });
  for (const bad of ["", "32", "41/40", "3/0", "a/b"]) assert.equal(parseMark(bad), null);
});

test("papers combine by weight, or by total marks when weights are missing", () => {
  near(examResult([paper("30/40", "40"), paper("45/50", "60")])!.percent, 0.4 * 75 + 0.6 * 90);
  near(examResult([paper("30/40", "40"), paper("45/50")])!.percent, (75 / 90) * 100);
  assert.equal(examResult([paper("")]), null);
});

test("Sem 1 report: 5% FA 1 + 10% CT 1 + 20% Sem 1, scaled to 100", () => {
  const r = consolidate(report("y1-r1"), {
    "y1-fa1": { papers: [paper("8/10")], absent: false },
    "y1-ct1": { papers: [paper("35/50")], absent: false },
    "y1-sem1": { papers: [paper("60/100")], absent: false },
  }, CRITERIA.II)!;
  near(r.percent, (5 * 80 + 10 * 70 + 20 * 60) / 35);
  assert.deepEqual(r.missing, []);
});

test("Year 1 report uses all six exams and adds up to 100", () => {
  const weights = report("y1-r2").weights;
  assert.equal(Object.values(weights).reduce((a, b) => a + b, 0), 100);
  const all = Object.fromEntries(Object.keys(weights).map((k) => [k, { papers: [paper("7/10")], absent: false }]));
  near(consolidate(report("y1-r2"), all, CRITERIA.II)!.percent, 70);
});

test("Abs*/LJ switches to total marks over exams sat", () => {
  const r = consolidate(report("y1-r1"), {
    "y1-fa1": { papers: [], absent: true },
    "y1-ct1": { papers: [paper("40/50")], absent: false },
    "y1-sem1": { papers: [paper("50/100")], absent: false },
  }, CRITERIA.II)!;
  near(r.percent, (90 / 150) * 100);
  assert.deepEqual(r.absent, ["y1-fa1"]);
});

test("missing exams are left out and reported", () => {
  const r = consolidate(report("y1-r1"), { "y1-fa1": { papers: [paper("9/10")], absent: false } }, CRITERIA.II)!;
  near(r.percent, 90);
  assert.deepEqual(r.missing, ["y1-ct1", "y1-sem1"]);
});

test("school grading criteria", () => {
  assert.equal(toPoints(90, CRITERIA.I), 7);
  assert.equal(toPoints(89.4, CRITERIA.I), 6);
  assert.equal(toPoints(89.5, CRITERIA.I), 7);
  assert.equal(toPoints(45, CRITERIA.I), 4);
  assert.equal(toPoints(44, CRITERIA.I), 3);
  assert.equal(toPoints(85, CRITERIA.II), 7);
  assert.equal(toPoints(40, CRITERIA.II), 4);
  assert.equal(toPoints(19, CRITERIA.II), 1);
});

test("subjects map to the report card's criteria", () => {
  assert.deepEqual(criteriaFor("english-a-lit", "HL", 1), { name: "I", listed: true });
  assert.deepEqual(criteriaFor("english-a-lit", "SL", 1), { name: "II", listed: true });
  assert.deepEqual(criteriaFor("spanish-ab", "SL", 2), { name: "I", listed: true });
  assert.deepEqual(criteriaFor("french-ab", "SL", 2), { name: "II", listed: true });
  assert.deepEqual(criteriaFor("physics", "HL", 4), { name: "II", listed: true });
  assert.deepEqual(criteriaFor("french-b", "HL", 2), { name: "I", listed: false });
  assert.deepEqual(criteriaFor("music", "SL", 6), { name: "I", listed: false });
});

test("predicted grade averages Year 1 and Year 2 (20% IA + 80% Sem 1)", () => {
  const y1Keys = Object.keys(report("y1-r2").weights);
  const y1 = consolidate(report("y1-r2"), Object.fromEntries(y1Keys.map((k) => [k, { papers: [paper("6/10")], absent: false }])), CRITERIA.II);
  const y2 = consolidate(report("y2-r1"), {
    "y2-ia": { papers: [paper("20/24")], absent: false },
    "y2-sem1": { papers: [paper("70/100")], absent: false },
  }, CRITERIA.II);
  near(y2!.percent, 0.2 * (20 / 24) * 100 + 0.8 * 70);
  const p = predict(y1, y2, CRITERIA.II)!;
  near(p.percent, (60 + y2!.percent) / 2);
  assert.equal(p.points, 5);
  assert.ok(p.complete);
  assert.equal(predict(null, y2, CRITERIA.II)!.complete, false);
});

test("school predicted thresholds", () => {
  const ok = parseThresholds({ 7: "82", 6: "70", 5: "58", 4: "45", 3: "33", 2: "20%" });
  assert.equal(ok.problem, null);
  assert.equal(toPoints(82, ok.table!), 7);
  assert.equal(toPoints(81, ok.table!), 6);
  assert.equal(toPoints(19, ok.table!), 1);
  assert.deepEqual(parseThresholds({}), { table: null, problem: null });
  assert.ok(parseThresholds({ 7: "82" }).problem);
  assert.ok(parseThresholds({ 7: "70", 6: "75", 5: "58", 4: "45", 3: "33", 2: "20" }).problem);
});
