import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalize,
  judge,
  deal,
  answer,
  next,
  createRun,
  activeVersion,
} from "../public/js/game.js";
const answers = [
  { name: "Québec", score: 60, aliases: ["QC"] },
  { name: "Quiber", score: 85 },
  { name: "Acer", score: 10 },
];
const pack = {
  id: "test",
  prompts: Array.from({ length: 16 }, (_, i) => ({ id: String(i), answers })),
};
test("accent and alias matches, conservative unambiguous typo correction", () => {
  assert.equal(normalize(" Île-du-Prince "), "ileduprince");
  assert.equal(judge(answers, "QC").name, "Québec");
  assert.equal(judge(answers, "qubeec").name, "Québec");
  assert.equal(judge([{ name: "reader" }, { name: "leader" }], "header"), null);
  assert.equal(judge(answers, "ace"), null);
  assert.equal(judge(answers, "      "), null);
});
test("deals seven distinct daily prompts and shuffles unlimited", () => {
  const a = deal(pack, "test|2026-12-02");
  assert.equal(new Set(a).size, 7);
  assert.deepEqual(a, deal(pack, "test|2026-12-02"));
  assert.notDeepEqual(a, deal(pack, "test|2026-12-03"));
  assert.notDeepEqual(deal(pack), deal(pack));
});
test("expiry, double submissions, continuation, persistent results and recap", () => {
  let r = createRun(pack, "daily", "2026-12-02", "a.json", 1000);
  assert.equal(r.deadline, 26000);
  r = answer(r, pack, "QC", 25999);
  assert.equal(r.results[0].score, 60);
  assert.equal(answer(r, pack, "QC", 25999), r);
  r = next(r, 30000);
  assert.equal(r.deadline, 55000);
  r = answer(r, pack, "QC", 55000);
  assert.equal(r.results[1].score, 0);
  assert.equal(r.results[1].timeout, true);
  for (let i = 2; i < 7; i++) r = answer(next(r, 70000), pack, "Quebec", 71000);
  assert.equal(next(r, 80000).phase, "done");
});
test("bank activation respects UTC day", () => {
  const versions = [
    { from: "2026-01-01", file: "a" },
    { from: "2026-12-03", file: "b" },
  ];
  assert.equal(activeVersion(versions, "2026-12-02").file, "a");
  assert.equal(activeVersion(versions, "2026-12-03").file, "b");
});

test("terminal plus signs distinguish filesystem and language names", () => {
  assert.equal(normalize("HFS+"), normalize("HFSPlus"));
  assert.notEqual(normalize("C++"), normalize("C"));
});
