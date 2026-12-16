import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { worlds } from "../public/js/worlds.js";
import {
  activeVersion,
  createRun,
  deal,
  answer,
  next,
  judge,
} from "../public/js/game.js";

test("every shipped world can complete daily and unlimited with its seven handpicked gems", async () => {
  const root = new URL("../public/packs/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("index.json", root)));
  const day = new Date().toISOString().slice(0, 10);
  const edition = activeVersion(manifest.versions, day);
  const latest = manifest.versions.at(-1);
  const latestBank = JSON.parse(await readFile(new URL(latest.file, root)));
  assert.deepEqual(
    latestBank.map((p) => p.id).sort(),
    Object.keys(worlds).sort(),
  );
  const editions =
    edition.file === latest.file
      ? [[latest.file, latestBank]]
      : [
          [edition.file, JSON.parse(await readFile(new URL(edition.file, root)))],
          [latest.file, latestBank],
        ];
  for (const [file, bank] of editions) {
    for (const p of bank) {
      if (!worlds[p.id]) continue;
      assert.ok(p.prompts.length > 7, p.id);
      assert.equal(worlds[p.id].tiers.length, 6);
      for (const prompt of p.prompts) {
        assert.ok(
          p.sources.some((s) => s.id === prompt.source),
          prompt.id,
        );
        const gems = prompt.answers.filter((a) => a.score === 100);
        assert.equal(gems.length, 1, prompt.id);
        assert.equal(judge(prompt.answers, gems[0].name).score, 100);
      }
      for (const mode of ["daily", "unlimited"]) {
        let r = createRun(p, mode, day, file, 0);
        while (r.phase !== "done") {
          const prompt = p.prompts.find((q) => q.id === r.ids[r.results.length]);
          const gem = prompt.answers.find((a) => a.score === 100);
          r = answer(r, p, gem.name, 1000);
          r = next(JSON.parse(JSON.stringify(r)), 2000);
        }
        assert.equal(
          r.results.reduce((sum, x) => sum + x.score, 0),
          700,
          p.id + " " + mode,
        );
      }
    }
  }
});

test("two complete unlimited runs use different questions in every current world", async () => {
  const root = new URL("../public/packs/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("index.json", root)));
  const { file } = manifest.versions.at(-1);
  const bank = JSON.parse(await readFile(new URL(file, root)));
  for (const pack of bank) {
    const first = createRun(pack, "unlimited", "2026-12-03", file, 0);
    const second = createRun(
      pack,
      "unlimited",
      "2026-12-03",
      file,
      0,
      first.ids,
    );
    assert.ok(pack.prompts.length >= 14, pack.id);
    assert.equal(new Set([...first.ids, ...second.ids]).size, 14, pack.id);
    const groups = first.ids.map((id) => {
      const prompt = pack.prompts.find((p) => p.id === id);
      return prompt.group ?? id;
    });
    assert.equal(new Set(groups).size, 7, pack.id);
  }
});

test("daily runs have zero repeats for 3+ months on full worlds and full-cycle zero repeats on deep-dive worlds", async () => {
  const root = new URL("../public/packs/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("index.json", root)));
  const { file } = manifest.versions.at(-1);
  const bank = JSON.parse(await readFile(new URL(file, root)));
  const start = Date.parse("2026-12-17T00:00:00Z");
  for (const pack of bank) {
    const meta = worlds[pack.id];
    const slots = Math.floor(pack.prompts.length / 7);
    if (meta.scale === "full") {
      assert.ok(pack.prompts.length >= 644, `${pack.id} has ${pack.prompts.length} prompts`);
      const seen = new Set();
      for (let d = 0; d < 92; d++) {
        const day = new Date(start + d * 86400000).toISOString().slice(0, 10);
        for (const id of deal(pack, `${pack.id}|${day}`)) seen.add(id);
      }
      assert.equal(seen.size, 644, pack.id);
    } else {
      assert.ok(pack.prompts.length >= 140, `${pack.id} has ${pack.prompts.length} prompts`);
      const seen = new Set();
      for (let d = 0; d < slots; d++) {
        const day = new Date(start + d * 86400000).toISOString().slice(0, 10);
        for (const id of deal(pack, `${pack.id}|${day}`)) seen.add(id);
      }
      assert.equal(seen.size, slots * 7, pack.id);
    }
  }
});
