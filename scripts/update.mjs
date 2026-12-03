import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalize } from "../public/js/game.js";
import { adapters } from "./sources.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const cache = join(root, ".krillport-cache");
const output = join(root, "public/packs");
const hash = (text) => createHash("sha256").update(text).digest("hex");
const sorted = (values) =>
  [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const scores = new Set([10, 15, 30, 60, 85, 100]);
const keys = (answer) =>
  [answer.name, ...(answer.aliases ?? [])].map(normalize).filter(Boolean);
const date = (instant) => instant.toISOString().slice(0, 10);
const manifestName = "index.json";

async function optional(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function atomic(path, body) {
  await mkdir(dirname(path), { recursive: true });
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, body);
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

function requireText(value, message) {
  if (typeof value !== "string" || !value.trim()) throw Error(message);
}

function unique(records, where) {
  if (!Array.isArray(records) || !records.length)
    throw Error("Missing " + where);
  const seen = new Set();
  for (const record of records) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(record?.id ?? "") || seen.has(record.id))
      throw Error("Invalid or duplicate id in " + where + ": " + record?.id);
    seen.add(record.id);
  }
  return seen;
}

export function validate(bank) {
  unique(bank, "worlds");
  for (const pack of bank) {
    const refs = unique(pack.sources, pack.id + " sources");
    for (const s of pack.sources) {
      requireText(s.name, "Missing source title " + s.id);
      if (!["https:", "http:"].includes(new URL(s.url).protocol))
        throw Error("Invalid source URL " + s.id);
    }
    unique(pack.prompts, pack.id + " prompts");
    if (pack.prompts.length < 8)
      throw Error(pack.id + " needs at least eight prompts");
    for (const prompt of pack.prompts) {
      const path = pack.id + "/" + prompt.id;
      requireText(prompt.text, "Missing question " + path);
      requireText(prompt.method, "Missing scoring method " + path);
      if (!refs.has(prompt.source))
        throw Error("Unknown source " + path + " " + prompt.source);
      if (
        !Array.isArray(prompt.answers) ||
        prompt.answers.filter((a) => a.score === 100).length !== 1
      )
        throw Error("Expected one gem in " + path);
      const owners = new Map();
      for (const a of prompt.answers) {
        requireText(a.name, "Missing answer " + path);
        if (
          !normalize(a.name) ||
          !scores.has(a.score) ||
          !refs.has(a.source ?? prompt.source)
        )
          throw Error("Invalid answer " + path + " " + a.name);
        if (
          a.aliases !== undefined &&
          (!Array.isArray(a.aliases) ||
            a.aliases.some((v) => typeof v !== "string" || !normalize(v)))
        )
          throw Error("Invalid alias " + path + " " + a.name);
        for (const key of keys(a)) {
          if (owners.has(key) && owners.get(key) !== a)
            throw Error(
              "Alias collision in " +
                path +
                ": " +
                a.name +
                " / " +
                owners.get(key).name,
            );
          owners.set(key, a);
        }
      }
    }
  }
}

function addAliases(answer, labels) {
  const existing = new Set(keys(answer));
  const aliases = [...(answer.aliases ?? [])];
  for (const label of labels) {
    const key = normalize(label);
    if (key && !existing.has(key)) {
      aliases.push(label);
      existing.add(key);
    }
  }
  if (aliases.length) answer.aliases = sorted(aliases);
}

export function mergeFeed(bank, adapter, rows, previous = []) {
  if (!Array.isArray(rows) || !rows.length)
    throw Error("Empty feed for " + adapter.world + "/" + adapter.prompt);
  const locate = (bank) =>
    bank
      .find((p) => p.id === adapter.world)
      ?.prompts.find((p) => p.id === adapter.prompt);
  const prompt = locate(bank);
  if (!prompt || prompt.source !== adapter.source)
    throw Error(
      "Missing adapter target " + adapter.world + "/" + adapter.prompt,
    );
  const history = locate(previous)?.answers ?? [];
  const oldById = new Map(
    history.flatMap((a) => (a.upstreamIds ?? []).map((id) => [id, a])),
  );
  const names = new Map(),
    identities = new Map();
  const index = (a) => {
    keys(a).forEach((k) => names.set(k, a));
    (a.upstreamIds ?? []).forEach((k) => identities.set(k, a));
  };
  prompt.answers.forEach(index);
  const pending = [];
  let added = 0;
  for (const row of [...rows].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  )) {
    if (
      !row.id ||
      typeof row.name !== "string" ||
      !Number.isFinite(row.score) ||
      ![10, 30, 60, 85].includes(row.score)
    )
      throw Error("Malformed record in " + adapter.source);
    if (!normalize(row.name)) {
      pending.push(row.id + " has no matchable name");
      continue;
    }
    const prior = oldById.get(row.id);
    const spellings = [
      row.name,
      ...(row.aliases ?? []),
      ...(prior ? [prior.name, ...(prior.aliases ?? [])] : []),
    ];
    const matches = new Set(
      [
        identities.get(row.id),
        ...spellings.map((s) => names.get(normalize(s))),
      ].filter(Boolean),
    );
    if (matches.size > 1) {
      pending.push(row.id + " matches multiple accepted answers");
      continue;
    }
    let answer = matches.values().next().value;
    if (!answer) {
      answer = {
        name: row.name,
        score: row.score,
        source: adapter.source,
        imported: true,
      };
      prompt.answers.push(answer);
      added++;
    } else if (answer.imported) {
      // Different listings can have the same accepted title. Use its most familiar appearance.
      answer.score = Math.min(answer.score, row.score);
    }
    addAliases(answer, spellings);
    answer.upstreamIds = sorted(
      new Set([...(answer.upstreamIds ?? []), row.id]),
    );
    index(answer);
  }
  if (adapter.history) {
    for (const old of history.filter((a) => a.imported)) {
      if (
        (old.upstreamIds ?? []).some((id) => identities.has(id)) ||
        keys(old).some((k) => names.has(k))
      )
        continue;
      const a = structuredClone(old);
      prompt.answers.push(a);
      index(a);
    }
  }
  if (!prompt.method.includes(adapter.method))
    prompt.method += " " + adapter.method;
  return { added, pending };
}

async function readVersion(dir, v) {
  if (!/^bank-[a-f0-9]{20}\.json$/.test(v.file))
    throw Error("Invalid bank filename");
  const body = await readFile(join(dir, v.file), "utf8");
  if (v.file !== "bank-" + hash(body).slice(0, 20) + ".json")
    throw Error("Damaged bank " + v.file);
  return JSON.parse(body);
}

async function manifest(dir) {
  const data = await optional(join(dir, manifestName));
  if (data === null) return { versions: [] };
  if (
    !Array.isArray(data.versions) ||
    !data.versions.length ||
    data.versions.some(
      (v, i) =>
        !/^\d{4}-\d\d-\d\d$/.test(v.from) ||
        (i && v.from <= data.versions[i - 1].from),
    )
  )
    throw Error("Invalid daily manifest");
  return data;
}

export async function publish(dir, bank, today) {
  validate(bank);
  const old = await manifest(dir);
  const body = JSON.stringify(bank) + "\n";
  const file = "bank-" + hash(body).slice(0, 20) + ".json";
  if (old.versions.at(-1)?.file === file) return old;
  const from = old.versions.length
    ? date(new Date(Date.parse(today + "T00:00:00Z") + 86400000))
    : today;
  const versions = old.versions.filter((v) => v.from < from);
  if (versions.at(-1)?.file !== file) versions.push({ from, file });
  await atomic(join(dir, file), body);
  await atomic(
    join(dir, manifestName),
    JSON.stringify({ versions }, null, 2) + "\n",
  );
  return { versions };
}

async function download(url) {
  const filename = join(cache, "http", hash(url) + ".json");
  const old = await optional(filename);
  if (old && old.freshUntil > Date.now()) return old.body;
  const headers = {
    "User-Agent": "Krillport/1.0 (source refresh; self-hosted trivia)",
  };
  if (old?.etag) headers["If-None-Match"] = old.etag;
  if (old?.modified) headers["If-Modified-Since"] = old.modified;
  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(25000),
      });
    } catch (error) {
      if (attempt) throw error;
      continue;
    }
    if (response.status === 304 && old) return old.body;
    if (response.ok) break;
    if (attempt || ![429, 500, 502, 503, 504].includes(response.status))
      throw Error("HTTP " + response.status + " at " + url);
    const delay = Math.min(
      5000,
      Math.max(1200, Number(response.headers.get("retry-after") || 0) * 1000),
    );
    await new Promise((done) => setTimeout(done, delay));
  }
  const body = await response.text();
  const ttl = /\bmax-age=(\d+)/i.exec(
    response.headers.get("cache-control") ?? "",
  );
  await atomic(
    filename,
    JSON.stringify({
      body,
      etag: response.headers.get("etag"),
      modified: response.headers.get("last-modified"),
      freshUntil: Date.now() + Math.min(3600, Number(ttl?.[1] ?? 0)) * 1000,
    }),
  );
  return body;
}

export const client = {
  text: download,
  json: async (url) => JSON.parse(await download(url)),
};
export async function refresh(authored, feeds, dir, today, network = client) {
  validate(authored);
  const existing = await manifest(dir);
  const previous = existing.versions.length
    ? await readVersion(dir, existing.versions.at(-1))
    : [];
  const bank = structuredClone(authored);
  const report = [];
  const errors = [];
  for (const feed of feeds) {
    try {
      const rows = await feed.load(network);
      const { pending } = mergeFeed(bank, feed, rows, previous);
      const answers = bank
        .find((p) => p.id === feed.world)
        .prompts.find((p) => p.id === feed.prompt).answers;
      const prior =
        previous
          .find((p) => p.id === feed.world)
          ?.prompts.find((p) => p.id === feed.prompt)?.answers ?? [];
      const before = new Map(
        prior.map((a) => [normalize(a.name), JSON.stringify(a)]),
      );
      const after = new Map(
        answers.map((a) => [normalize(a.name), JSON.stringify(a)]),
      );
      const added = [...after.keys()].filter((k) => !before.has(k)).length;
      const changed = [...after.keys()].filter(
        (k) => before.has(k) && before.get(k) !== after.get(k),
      ).length;
      const removed = [...before.keys()].filter((k) => !after.has(k)).length;
      report.push({
        source: feed.source,
        records: rows.length,
        added,
        changed,
        removed,
        pending,
      });
      console.log(
        feed.source +
          ": " +
          rows.length +
          " upstream, +" +
          added +
          " / ~" +
          changed +
          " / -" +
          removed +
          ", " +
          pending.length +
          " for review",
      );
    } catch (error) {
      errors.push(feed.source + ": " + error.message);
    }
  }
  if (errors.length)
    throw Error(
      "Refresh failed. Published banks retained.\n" + errors.join("\n"),
    );
  const result = await publish(dir, bank, today);
  return { manifest: result, report };
}

async function checkEditorial(authored) {
  const reports = [];
  const pack = authored.find((p) => p.id === "dojangillion");
  for (const source of pack?.sources ?? []) {
    const path = "data/review/" + source.id + ".sha256";
    try {
      const body = await download(source.url);
      const content = body
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!content) throw Error("Empty source");
      const digest = hash(content);
      let reviewed = "";
      try {
        reviewed = (await readFile(join(root, path), "utf8")).trim();
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
      reports.push({
        source: source.id,
        url: source.url,
        status:
          reviewed === digest
            ? "reviewed"
            : reviewed
              ? "changed"
              : "needs initial review",
        digest,
        path,
      });
    } catch (error) {
      reports.push({
        source: source.id,
        url: source.url,
        status: "check manually",
        reason: error.message,
      });
    }
  }
  return reports;
}

async function main(args) {
  const allowed = ["--validate", "--bundled"];
  if (args.length > 1 || args.some((a) => !allowed.includes(a)))
    throw Error("Usage: node scripts/update.mjs [--validate | --bundled]");
  const files = (await readdir(join(root, "data")))
    .filter((n) => n.endsWith(".json"))
    .sort();
  const authored = await Promise.all(
    files.map((f) => optional(join(root, "data", f))),
  );
  validate(authored);
  if (args.includes("--validate")) {
    const index = await manifest(output);
    if (!index.versions.length) throw Error("Missing published banks");
    for (const v of index.versions) validate(await readVersion(output, v));
    console.log(
      authored.length +
        " authored worlds and " +
        index.versions.length +
        " published version(s) valid.",
    );
    return;
  }
  await mkdir(cache, { recursive: true });
  const lock = join(cache, "update.lock");
  const fd = await open(lock, "wx").catch((e) => {
    if (e.code === "EEXIST")
      throw Error(
        "An update holds " +
          lock +
          ". See docs/data.md if a previous run was killed.",
      );
    throw e;
  });
  try {
    await fd.writeFile(String(process.pid));
    const today = date(new Date());
    if (args.includes("--bundled")) {
      if ((await manifest(output)).versions.length)
        throw Error("--bundled bootstraps an empty output directory only");
      await publish(output, authored, today);
    } else {
      const { manifest: index, report } = await refresh(
        authored,
        adapters,
        output,
        today,
      );
      const editorial = await checkEditorial(authored);
      await atomic(
        join(cache, "review.json"),
        JSON.stringify({ feeds: report, editorial }, null, 2) + "\n",
      );
      for (const s of editorial)
        console.log("Editorial " + s.source + ": " + s.status);
      console.log(
        "Published " +
          index.versions.at(-1).file +
          " effective " +
          index.versions.at(-1).from +
          " UTC. Review details in .krillport-cache/review.json",
      );
    }
  } finally {
    await fd.close();
    await rm(lock, { force: true });
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
