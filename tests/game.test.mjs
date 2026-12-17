import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalize,
  judge,
  suggest,
  deal,
  dailyDaysLeft,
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
  assert.equal(judge([{ name: "Vancouver" }], "Vancouevrr").name, "Vancouver");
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

test("a rejected or unconfirmed guess leaves the timer and round untouched", () => {
  const r = createRun(pack, "daily", "2026-12-03", "a.json", 0);
  assert.equal(answer(r, pack, "zzqxvvxxzz", 5000), r);
  assert.equal(answer(r, pack, "qubeec", 7000), r);
  assert.equal(answer(r, pack, "Québec", 8000).results[0].score, 60);
  assert.equal(answer(r, pack, "unrecognized", 25000).results[0].timeout, true);
});

test("unlimited prefers unseen prompts and rounds spread related questions out", () => {
  const related = {
    ...pack,
    prompts: pack.prompts.map((p, i) => ({ ...p, group: String(i % 8) })),
  };
  const ids = deal(related, "first");
  assert.equal(new Set(ids.map((id) => Number(id) % 8)).size, 7);
  const nextIds = deal(related, "second", ids);
  assert.equal(nextIds.filter((id) => ids.includes(id)).length, 0);
  const partial = deal(related, "third", [...ids, ...nextIds]);
  assert.equal(new Set(partial).size, 7);
  assert.ok(
    related.prompts.every((p) =>
      [...ids, ...nextIds, ...partial].includes(p.id),
    ),
  );
});

test("daily runs cycle through all prompts without repeating across consecutive days", () => {
  const cyclePack = {
    id: "cycle-test",
    prompts: Array.from({ length: 28 }, (_, i) => ({
      id: "p" + i,
      group: "g" + (i % 7),
      answers,
    })),
  };
  const days = ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];
  const dealt = days.map((d) => deal(cyclePack, "cycle-test|" + d));
  assert.deepEqual(dealt[0], deal(cyclePack, "cycle-test|2026-12-17"));
  assert.equal(new Set(dealt.flat()).size, 28);
  assert.equal(dailyDaysLeft(cyclePack, "2026-12-17"), 4);
  assert.equal(dailyDaysLeft(cyclePack, "2026-12-18"), 3);
  assert.equal(dailyDaysLeft(cyclePack, "2026-12-20"), 1);
  assert.equal(dailyDaysLeft(cyclePack, "2026-12-21"), 4);
  const expanded = {
    ...cyclePack,
    prompts: Array.from({ length: 42 }, (_, i) => ({
      id: "p" + i,
      answers,
    })),
  };
  assert.equal(dailyDaysLeft(expanded, "2026-12-18"), 5);
});

test("canonical variants match immediately while typos and partial titles suggest helpfully without leaking short guesses", () => {
  const tracks = [
    { name: "Lucid Dreams", score: 10 },
    { name: "Lucid Dreams (Remix) [feat. Lil Uzi Vert]", score: 85, aliases: ["Lucid Dreams Remix"] },
    { name: "All Girls Are the Same", score: 10 },
    { name: "Black & White", score: 30 },
    { name: "Armed and Dangerous", score: 30 },
    { name: "Lean wit Me", score: 15 },
    { name: "Tell Me U Luv Me (with Trippie Redd)", score: 60 },
    { name: "Wasted (feat. Lil Uzi Vert)", score: 30 },
    { name: "Attachments (leak)", score: 60 },
    { name: "The Bees Knees", score: 100 },
    { name: "World Tour (Aquafina)", score: 60 },
    { name: "Until the Plug Comes Back Around", score: 100 },
    { name: "Blood on My Jeans", score: 60 },
    { name: "Rockstar in His Prime", score: 60 },
    { name: "Goodbye & Good Riddance", score: 10 },
    { name: "Robbery", score: 10 },
    { name: "Marshmello", score: 10 },
    { name: "Ski Mask the Slump God", score: 30 },
    { name: "Ain't Livin Right (feat. Gunna)", score: 60 },
  ];

  // Canonical exact equivalence works with exact: true
  assert.equal(judge(tracks, "Black and White", { exact: true })?.name, "Black & White");
  assert.equal(judge(tracks, "Armed & Dangerous", { exact: true })?.name, "Armed and Dangerous");
  assert.equal(judge(tracks, "Lean With Me", { exact: true })?.name, "Lean wit Me");
  assert.equal(judge(tracks, "Tell Me You Love Me", { exact: true })?.name, "Tell Me U Luv Me (with Trippie Redd)");
  assert.equal(judge(tracks, "Wasted", { exact: true })?.name, "Wasted (feat. Lil Uzi Vert)");
  assert.equal(judge(tracks, "Attachments", { exact: true })?.name, "Attachments (leak)");
  assert.equal(judge(tracks, "Bees Knees", { exact: true })?.name, "The Bees Knees");
  assert.equal(judge(tracks, "Aquafina", { exact: true })?.name, "World Tour (Aquafina)");
  assert.equal(judge(tracks, "Ain't Living Right", { exact: true })?.name, "Ain't Livin Right (feat. Gunna)");
  assert.equal(judge(tracks, "Lucid Dreams", { exact: true })?.name, "Lucid Dreams");

  // Helpful autocorrect & partial-title matches (only with exact: false)
  for (const [guess, expected] of [
    ["all girls are same", "All Girls Are the Same"],
    ["blood on jeans", "Blood on My Jeans"],
    ["until the plug", "Until the Plug Comes Back Around"],
    ["goodbye good ridance", "Goodbye & Good Riddance"],
    ["robrey", "Robbery"],
    ["marshmelo", "Marshmello"],
    ["ski mask", "Ski Mask the Slump God"],
    ["rockstar in prime", "Rockstar in His Prime"],
  ]) {
    assert.equal(judge(tracks, guess, { exact: true }), null, `${guess} should require confirmation`);
    assert.equal(judge(tracks, guess)?.name, expected, `${guess} -> ${expected}`);
  }

  // Short generic tokens or true ties do not auto-pick a single answer
  assert.equal(judge(tracks, "lil"), null);
  assert.equal(judge(tracks, "the"), null);
  assert.equal(suggest(tracks, "lil").length, 0);
  assert.deepEqual(
    suggest([{ name: "reader", score: 10 }, { name: "leader", score: 10 }], "header").map((x) => x.name),
    ["reader", "leader"],
  );
});
