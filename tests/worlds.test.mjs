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

test("daily runs have zero repeats across the full bank cycle in every curated world", async () => {
  const root = new URL("../public/packs/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("index.json", root)));
  const { file } = manifest.versions.at(-1);
  const bank = JSON.parse(await readFile(new URL(file, root)));
  const start = Date.parse("2026-12-17T00:00:00Z");
  for (const pack of bank) {
    const slots = Math.floor(pack.prompts.length / 7);
    assert.ok(pack.prompts.length >= 140, `${pack.id} has ${pack.prompts.length} prompts`);
    const seen = new Set();
    for (let d = 0; d < slots; d++) {
      const day = new Date(start + d * 86400000).toISOString().slice(0, 10);
      for (const id of deal(pack, `${pack.id}|${day}`)) seen.add(id);
    }
    assert.equal(seen.size, slots * 7, pack.id);
  }
});

test("all six vetted banks pass grammar, off-topic, and factual regression gates", async () => {
  const root = new URL("../public/packs/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("index.json", root)));
  const { file } = manifest.versions.at(-1);
  const bank = JSON.parse(await readFile(new URL(file, root)));
  const byId = Object.fromEntries(bank.map((p) => [p.id, p]));

  for (const pack of bank) {
    for (const p of pack.prompts) {
      assert.ok(
        !/\b(?:a)\s+[aeiou]/i.test(p.text) ||
          /\ba\s+(?:user|uni|euro|one|u\.s\.|u\.k\.|u\s)/i.test(p.text),
        `Broken article grammar in ${pack.id}/${p.id}: ${p.text}`,
      );
      assert.ok(
        !/category:/i.test(p.text),
        `Raw Wikipedia category in ${pack.id}/${p.id}: ${p.text}`,
      );
      for (const a of p.answers) {
        assert.ok(
          !/^(?:List of|Category:|Template:|Wikipedia:|Portal:|Draft:)/i.test(a.name),
          `Wikipedia namespace trash in ${pack.id}/${p.id}: ${a.name}`,
        );
      }
    }
  }

  const text808 = JSON.stringify(byId["808illion"]);
  const promptTexts808 = byId["808illion"].prompts.map((p) => p.text).join("\n");
  for (const forbiddenSubject of [
    "Jack Harlow",
    "Rick Ross",
    "Dave East",
    "42 Dugg",
    "Pop Smoke",
    "Meek Mill",
    "Big Sean",
    "Moneybagg Yo",
    "Tee Grizzley",
  ]) {
    assert.ok(!promptTexts808.includes(forbiddenSubject), `808illion prompts must not include ${forbiddenSubject}`);
  }
  for (const forbidden of [
    "Dave Matthews Band",
    "Luciano Pavarotti",
    "London Symphony Orchestra",
    "Scott Weiland",
    "Wish - Cast",
    "Ken Carson & Cory Miller",
    "NITROUS",
  ]) {
    assert.ok(!text808.includes(forbidden), `808illion must not include ${forbidden}`);
  }
  for (const required of [
    "Playboi Carti",
    "Ken Carson",
    "Destroy Lonely",
    "Yeat",
    "Homixide Gang",
  ]) {
    assert.ok(text808.includes(required), `808illion must include ${required}`);
  }

  const textDoj = JSON.stringify(byId["dojangillion"]);
  for (const forbidden of ["Hugh Laurie", "Steve Redgrave", "Benjamin Spock", "Rusev"]) {
    assert.ok(!textDoj.includes(forbidden), `dojangillion must not include ${forbidden}`);
  }
  assert.ok(
    byId["dojangillion"].prompts
      .find((p) => p.id === "tkd-olympic-gold-women")
      ?.answers.some((a) => a.name === "Jade Jones"),
    "Jade Jones should appear in tkd-olympic-gold-women",
  );

  const pengMap = Object.fromEntries(byId["penguillion"].prompts.map((p) => [p.id, p]));
  assert.ok(
    !pengMap["projects-lang-python"].answers.some((a) => a.name === "Git"),
    "Git must not be listed under Python",
  );
  assert.ok(
    !pengMap["projects-lang-rust"].answers.some((a) => a.name === "Git"),
    "Git must not be listed under Rust",
  );
  assert.ok(
    !pengMap["projects-lang-cpp"].answers.some((a) => a.name === "Ubuntu"),
    "Ubuntu must not be listed under C++",
  );

  const mapAirports = byId["maplellion"].prompts.find((p) => p.id === "canada-major-airports");
  assert.ok(mapAirports, "maplellion must include canada-major-airports");
  assert.ok(
    !JSON.stringify(mapAirports).includes("Casino du Lac-Leamy"),
    "canada-major-airports must not include casinos",
  );
  assert.ok(
    mapAirports.answers.some((a) => a.name.includes("Toronto Pearson")),
    "Toronto Pearson must be an accepted airport",
  );
});

test("hub and every shipped world have complete metadata, icons, and 1200x630 preview cards", async () => {
  const pub = new URL("../public/", import.meta.url);
  const pages = [
    ["index.html", "https://krillport.pages.dev/", "https://krillport.pages.dev/og/harbour.png", "og/harbour.png"],
    ...Object.keys(worlds).map((id) => [
      `${id}/index.html`,
      `https://krillport.pages.dev/${id}/`,
      `https://krillport.pages.dev/og/${id}.png`,
      `og/${id}.png`,
    ]),
  ];
  for (const [htmlPath, canonical, ogImageUrl, ogRel] of pages) {
    const html = await readFile(new URL(htmlPath, pub), "utf8");
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}" />`), htmlPath);
    assert.ok(html.includes('property="og:title"'), htmlPath);
    assert.ok(html.includes('property="og:description"'), htmlPath);
    assert.ok(html.includes(`property="og:url" content="${canonical}"`), htmlPath);
    assert.ok(html.includes(`property="og:image" content="${ogImageUrl}"`), htmlPath);
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), htmlPath);
    assert.ok(html.includes('type="application/ld+json"'), htmlPath);
    assert.ok(html.includes('rel="manifest" href="/site.webmanifest"'), htmlPath);
    assert.ok(html.includes('href="/favicon.ico"'), htmlPath);
    const png = await readFile(new URL(ogRel, pub));
    assert.equal(png.readUInt32BE(16), 1200, ogRel);
    assert.equal(png.readUInt32BE(20), 630, ogRel);
  }
  for (const asset of [
    "favicon.ico",
    "favicon.svg",
    "favicon-16x16.png",
    "favicon-32x32.png",
    "apple-touch-icon.png",
    "icon-192.png",
    "icon-512.png",
    "site.webmanifest",
    "robots.txt",
    "sitemap.xml",
    "_headers",
    "_redirects",
    "_routes.json",
  ]) {
    const content = await readFile(new URL(asset, pub));
    assert.ok(content.length > 0, asset);
  }
  const manifest = JSON.parse(await readFile(new URL("site.webmanifest", pub), "utf8"));
  assert.equal(manifest.shortcuts.length, Object.keys(worlds).length);
  const sitemap = await readFile(new URL("sitemap.xml", pub), "utf8");
  const rootReadme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  for (const id of Object.keys(worlds)) {
    assert.ok(sitemap.includes(`https://krillport.pages.dev/${id}/`), id);
    const icon = await readFile(new URL(`${id}/icon.png`, pub));
    assert.equal(icon.readUInt32BE(16), 96, `${id}/icon.png`);
    assert.equal(icon.readUInt32BE(20), 96, `${id}/icon.png`);
    const worldReadme = await readFile(new URL(`${id}/README.md`, pub), "utf8");
    assert.ok(worldReadme.includes('src="icon.png"'), `${id}/README.md`);
    assert.ok(worldReadme.includes(`src="../og/${id}.png"`), `${id}/README.md`);
    assert.ok(worldReadme.includes(`https://krillport.pages.dev/${id}/`), `${id}/README.md`);
    assert.ok(worldReadme.includes("../../UNLICENSE"), `${id}/README.md`);
    assert.ok(worldReadme.includes("## Sources"), `${id}/README.md`);
    assert.ok(!worldReadme.includes("undefined"), `${id}/README.md`);
    assert.ok(rootReadme.includes(`(public/${id}/)`), `README.md link for ${id}`);
  }
});
