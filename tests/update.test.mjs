import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mergeFeed, publish, validate, refresh } from "../scripts/update.mjs";

const source = {
  id: "directory",
  name: "Sample app directory",
  url: "https://example.org/apps",
};
const prompt = {
  id: "apps",
  text: "Name a listed app",
  method: "Editorial tiers",
  source: "directory",
  answers: [
    { name: "Audacity", score: 100, aliases: ["Audio Editor"] },
    { name: "Firefox", score: 10 },
  ],
};
const pack = {
  id: "sample",
  sources: [source],
  prompts: Array.from({ length: 8 }, (_, i) => ({
    ...structuredClone(prompt),
    id: i ? "q" + i : "apps",
  })),
};
const adapter = {
  world: "sample",
  prompt: "apps",
  source: "directory",
  method: "Downloads estimate familiarity.",
};
const rows = [
  { id: "org.audacity", name: "Audacity", score: 30 },
  { id: "org.shop", name: "Shop Talk", score: 60, aliases: ["org.shop"] },
];

test("new records enter the correct prompt; reviewed tiers, aliases and provenance survive", () => {
  const bank = [structuredClone(pack)];
  const stats = mergeFeed(bank, adapter, rows);
  validate(bank);
  assert.equal(stats.added, 1);
  assert.equal(bank[0].prompts[1].answers.length, 2);
  const answers = bank[0].prompts[0].answers;
  assert.equal(answers.find((a) => a.name === "Audacity").score, 100);
  assert.ok(
    answers.find((a) => a.name === "Audacity").aliases.includes("Audio Editor"),
  );
  assert.equal(answers.find((a) => a.name === "Shop Talk").source, "directory");
  assert.equal(answers.find((a) => a.aliases?.includes("org.shop")).score, 60);
  const before = structuredClone(bank);
  mergeFeed(bank, adapter, rows, before);
  assert.deepEqual(bank, before);
});

test("ambiguity is reported and empty upstream payloads are rejected", () => {
  const bank = [structuredClone(pack)];
  const { pending } = mergeFeed(bank, adapter, [
    { id: "wrong", name: "Audacity", aliases: ["Firefox"], score: 60 },
  ]);
  assert.equal(pending.length, 1);
  assert.throws(() => mergeFeed(bank, adapter, []));
  const bad = structuredClone(bank);
  bad[0].prompts[0].answers[1].aliases = ["Aúdacity"];
  assert.throws(() => validate(bad), /collision/);
});

test("immutable daily versions, idempotence and failed refresh preserve published state", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "krillport-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const day = "2026-05-04";
  const bank = [structuredClone(pack)];
  const a = await publish(dir, bank, day);
  const b = await publish(dir, bank, day);
  assert.deepEqual(a, b);
  const enriched = structuredClone(bank);
  mergeFeed(enriched, adapter, rows);
  const c = await publish(dir, enriched, day);
  assert.deepEqual(
    c.versions.map((v) => v.from),
    [day, "2026-05-05"],
  );
  assert.deepEqual(
    JSON.parse(await readFile(join(dir, c.versions[0].file))),
    bank,
  );
  const before = await readFile(join(dir, "index.json"), "utf8");
  await assert.rejects(
    refresh(bank, [{ ...adapter, load: async () => [] }], dir, day),
    /empty/i,
  );
  assert.equal(await readFile(join(dir, "index.json"), "utf8"), before);
  assert.deepEqual(await publish(dir, enriched, "2026-05-05"), c);
});
