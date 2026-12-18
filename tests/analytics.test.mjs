import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { handleEvent } from "../functions/api/event.js";
import {
  OPT_OUT_KEY,
  ANALYTICS_HOSTS,
  isAnalyticsEnabledHost,
  getAnalyticsStatus,
  setOptOut,
  sendEvent,
  recordVisit,
  resetVisitForTests,
} from "../public/js/stats.js";

const SCHEMA_SQL = await readFile(
  new URL("../db/stats.sql", import.meta.url),
  "utf8",
);

function createMemoryD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);

  class Prepared {
    constructor(sql, params = []) {
      this.sql = sql;
      this.params = params;
    }
    bind(...params) {
      return new Prepared(this.sql, params);
    }
    async first() {
      const stmt = db.prepare(this.sql);
      return stmt.get(...this.params) ?? null;
    }
    async run() {
      const stmt = db.prepare(this.sql);
      const res = stmt.run(...this.params);
      return {
        success: true,
        meta: { changes: Number(res.changes ?? 0) },
      };
    }
  }

  return {
    _raw: db,
    prepare(sql) {
      return new Prepared(sql);
    },
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const out = [];
        for (const stmt of statements) {
          out.push(await stmt.run());
        }
        db.exec("COMMIT");
        return out;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
  };
}

function makeRequest(
  body,
  {
    method = "POST",
    url = "https://krillport.pages.dev/api/event",
    origin = "https://krillport.pages.dev",
    secFetchSite = "same-origin",
    ua = "Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/134.0",
    ip = "198.51.100.10",
    headers = {},
  } = {},
) {
  const reqHeaders = new Headers({
    "Content-Type": "application/json",
    ...(origin ? { Origin: origin } : {}),
    ...(secFetchSite ? { "Sec-Fetch-Site": secFetchSite } : {}),
    ...(ua !== null ? { "User-Agent": ua } : {}),
    ...(ip !== null ? { "CF-Connecting-IP": ip } : {}),
    ...headers,
  });
  return new Request(url, {
    method,
    headers: reqHeaders,
    body:
      method === "GET" || method === "HEAD"
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });
}

function dumpTotals(d1) {
  return d1._raw
    .prepare(
      "SELECT day, world, mode, unique_visitors, games_started, games_completed FROM daily_totals ORDER BY day, world, mode",
    )
    .all()
    .map((r) => ({ ...r }));
}

test("event endpoint rejects non-POST, cross-origin, oversized, and invalid payloads", async () => {
  const d1 = createMemoryD1();
  const env = { STATS_DB: d1 };

  const getRes = await handleEvent(
    makeRequest(null, { method: "GET" }),
    env,
    new Date("2026-12-17T12:00:00Z"),
  );
  assert.equal(getRes.status, 405);
  assert.equal(getRes.headers.get("allow"), "POST");

  const crossSite = await handleEvent(
    makeRequest({ type: "visit" }, { secFetchSite: "cross-site" }),
    env,
  );
  assert.equal(crossSite.status, 403);

  const badOrigin = await handleEvent(
    makeRequest({ type: "visit" }, { origin: "https://evil.example" }),
    env,
  );
  assert.equal(badOrigin.status, 403);

  const badJson = await handleEvent(makeRequest("{broken"), env);
  assert.equal(badJson.status, 400);

  const oversized = await handleEvent(
    makeRequest(JSON.stringify({ type: "visit", pad: "x".repeat(600) })),
    env,
  );
  assert.equal(oversized.status, 413);

  const badWorld = await handleEvent(
    makeRequest({ type: "play", world: "unknownworld", mode: "daily" }),
    env,
  );
  assert.equal(badWorld.status, 400);

  const badMode = await handleEvent(
    makeRequest({ type: "complete", world: "maplellion", mode: "ranked" }),
    env,
  );
  assert.equal(badMode.status, 400);

  assert.equal(dumpTotals(d1).length, 0);
});

test("event endpoint respects GPC, DNT, and bot filters without writing to D1", async () => {
  const d1 = createMemoryD1();
  const env = { STATS_DB: d1 };
  const now = new Date("2026-12-17T15:00:00Z");

  assert.equal(
    (
      await handleEvent(
        makeRequest({ type: "visit" }, { headers: { "Sec-GPC": "1" } }),
        env,
        now,
      )
    ).status,
    204,
  );
  assert.equal(
    (
      await handleEvent(
        makeRequest({ type: "visit" }, { headers: { DNT: "1" } }),
        env,
        now,
      )
    ).status,
    204,
  );
  assert.equal(
    (
      await handleEvent(
        makeRequest({ type: "visit" }, { ua: "Googlebot/2.1" }),
        env,
        now,
      )
    ).status,
    204,
  );
  assert.equal(
    (await handleEvent(makeRequest({ type: "visit" }, { ua: "" }), env, now))
      .status,
    204,
  );

  assert.equal(dumpTotals(d1).length, 0);
  assert.equal(
    d1._raw.prepare("SELECT COUNT(*) AS n FROM daily_seen").get().n,
    0,
  );
  assert.equal(
    d1._raw.prepare("SELECT COUNT(*) AS n FROM daily_salt").get().n,
    0,
  );
});

test("daily deduplication tracks unique visitors, themes played, and completions without storing PII", async () => {
  const d1 = createMemoryD1();
  const env = { STATS_DB: d1 };
  const now = new Date("2026-12-17T18:00:00Z");

  const ipA = "203.0.113.42";
  const uaA = "Mozilla/5.0 (X11; Linux x86_64) Firefox/134.0";
  const ipB = "198.51.100.77";
  const uaB = "Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/605.1";

  // Visitor A visits 3 times, starts 3 games across 2 themes, completes 1.
  for (let i = 0; i < 3; i++) {
    const res = await handleEvent(
      makeRequest({ type: "visit" }, { ip: ipA, ua: uaA }),
      env,
      now,
    );
    assert.equal(res.status, 204);
  }
  await handleEvent(
    makeRequest({ type: "play", world: "maplellion", mode: "daily" }, { ip: ipA, ua: uaA }),
    env,
    now,
  );
  await handleEvent(
    makeRequest({ type: "complete", world: "maplellion", mode: "daily" }, { ip: ipA, ua: uaA }),
    env,
    now,
  );
  await handleEvent(
    makeRequest({ type: "play", world: "maplellion", mode: "unlimited" }, { ip: ipA, ua: uaA }),
    env,
    now,
  );
  await handleEvent(
    makeRequest({ type: "play", world: "penguillion", mode: "daily" }, { ip: ipA, ua: uaA }),
    env,
    now,
  );

  // Visitor B only visits without starting any theme.
  await handleEvent(
    makeRequest({ type: "visit" }, { ip: ipB, ua: uaB }),
    env,
    now,
  );

  assert.deepEqual(dumpTotals(d1), [
    {
      day: "2026-12-17",
      world: "",
      mode: "",
      unique_visitors: 2,
      games_started: 0,
      games_completed: 0,
    },
    {
      day: "2026-12-17",
      world: "_any",
      mode: "",
      unique_visitors: 1,
      games_started: 3,
      games_completed: 1,
    },
    {
      day: "2026-12-17",
      world: "maplellion",
      mode: "",
      unique_visitors: 1,
      games_started: 0,
      games_completed: 0,
    },
    {
      day: "2026-12-17",
      world: "maplellion",
      mode: "daily",
      unique_visitors: 1,
      games_started: 1,
      games_completed: 1,
    },
    {
      day: "2026-12-17",
      world: "maplellion",
      mode: "unlimited",
      unique_visitors: 1,
      games_started: 1,
      games_completed: 0,
    },
    {
      day: "2026-12-17",
      world: "penguillion",
      mode: "",
      unique_visitors: 1,
      games_started: 0,
      games_completed: 0,
    },
    {
      day: "2026-12-17",
      world: "penguillion",
      mode: "daily",
      unique_visitors: 1,
      games_started: 1,
      games_completed: 0,
    },
  ]);

  // Verify no raw IP or User-Agent strings exist anywhere in SQLite.
  const allSeen = JSON.stringify(
    d1._raw.prepare("SELECT * FROM daily_seen").all(),
  );
  const allSalts = JSON.stringify(
    d1._raw.prepare("SELECT * FROM daily_salt").all(),
  );
  const allTotals = JSON.stringify(dumpTotals(d1));
  for (const blob of [allSeen, allSalts, allTotals]) {
    assert.ok(!blob.includes(ipA));
    assert.ok(!blob.includes(ipB));
    assert.ok(!blob.includes("Firefox"));
    assert.ok(!blob.includes("Safari"));
  }
});

test("UTC day rollover rotates salt and purges prior ephemeral hashes while keeping totals", async () => {
  const d1 = createMemoryD1();
  const env = { STATS_DB: d1 };

  await handleEvent(
    makeRequest({ type: "visit" }),
    env,
    new Date("2026-12-17T23:55:00Z"),
  );
  const day1Seen = d1._raw
    .prepare("SELECT day, token FROM daily_seen")
    .all()
    .map((r) => ({ ...r }));
  assert.equal(day1Seen.length, 1);
  assert.equal(day1Seen[0].day, "2026-12-17");

  await handleEvent(
    makeRequest({ type: "visit" }),
    env,
    new Date("2026-12-18T00:05:00Z"),
  );

  const salts = d1._raw
    .prepare("SELECT day FROM daily_salt")
    .all()
    .map((r) => r.day);
  const seenDays = d1._raw
    .prepare("SELECT day, token FROM daily_seen")
    .all()
    .map((r) => ({ ...r }));

  assert.deepEqual(salts, ["2026-12-18"]);
  assert.equal(seenDays.length, 1);
  assert.equal(seenDays[0].day, "2026-12-18");
  assert.notEqual(seenDays[0].token, day1Seen[0].token);

  const totals = dumpTotals(d1);
  assert.equal(totals.length, 2);
  assert.equal(totals[0].day, "2026-12-17");
  assert.equal(totals[0].unique_visitors, 1);
  assert.equal(totals[1].day, "2026-12-18");
  assert.equal(totals[1].unique_visitors, 1);
});

test("client analytics helper gates by host, respects GPC/DNT, and supports opt-out toggle", async () => {
  function memoryStorage() {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    };
  }

  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  };

  const liveLoc = { protocol: "https:", hostname: "krillport.pages.dev" };
  const liveRoot = new URL("https://krillport.pages.dev/");

  assert.equal(ANALYTICS_HOSTS.has("krillport.pages.dev"), true);
  assert.equal(isAnalyticsEnabledHost(liveLoc), true);
  assert.equal(
    isAnalyticsEnabledHost({ protocol: "http:", hostname: "krillport.pages.dev" }),
    false,
  );
  assert.equal(
    isAnalyticsEnabledHost({ protocol: "https:", hostname: "preview.krillport.pages.dev" }),
    false,
  );
  assert.equal(
    isAnalyticsEnabledHost({ protocol: "https:", hostname: "other.example" }),
    false,
  );
  assert.equal(
    isAnalyticsEnabledHost({ protocol: "file:", hostname: "" }),
    false,
  );
  assert.equal(
    isAnalyticsEnabledHost(
      { protocol: "https:", hostname: "trivia.example" },
      new Set(["trivia.example"]),
    ),
    true,
  );

  // Non-enabled hosts (localhost, preview domains, third-party hosts) never send events.
  for (const [loc, root] of [
    [{ protocol: "http:", hostname: "127.0.0.1" }, "http://127.0.0.1:4173/"],
    [{ protocol: "http:", hostname: "krillport.pages.dev" }, "http://krillport.pages.dev/"],
    [
      { protocol: "https:", hostname: "preview.krillport.pages.dev" },
      "https://preview.krillport.pages.dev/",
    ],
    [{ protocol: "https:", hostname: "other.example" }, "https://other.example/"],
    [{ protocol: "file:", hostname: "" }, "file:///index.html"],
  ]) {
    await sendEvent(
      { type: "visit" },
      {
        fetchFn: fakeFetch,
        location: loc,
        navigator: {},
        window: {},
        storage: memoryStorage(),
        root,
      },
    );
  }
  assert.equal(calls.length, 0);

  // Custom host works when explicitly opted in via hosts set.
  await sendEvent(
    { type: "visit" },
    {
      fetchFn: fakeFetch,
      location: { protocol: "https:", hostname: "trivia.example" },
      hosts: new Set(["trivia.example"]),
      navigator: {},
      window: {},
      storage: memoryStorage(),
      root: "https://trivia.example/",
    },
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://trivia.example/api/event");
  calls.length = 0;

  // GPC and DNT disable sending.
  assert.equal(
    getAnalyticsStatus({
      navigator: { globalPrivacyControl: true },
      window: {},
      storage: memoryStorage(),
    }),
    "browser-disabled",
  );
  assert.equal(
    getAnalyticsStatus({
      navigator: { doNotTrack: "1" },
      window: {},
      storage: memoryStorage(),
    }),
    "browser-disabled",
  );

  // Opt-out stores flag only while opted out, and removes it when re-enabled.
  const storage = memoryStorage();
  setOptOut(true, storage);
  assert.equal(storage.getItem(OPT_OUT_KEY), "off");
  assert.equal(
    getAnalyticsStatus({ navigator: {}, window: {}, storage }),
    "opted-out",
  );
  await sendEvent(
    { type: "play", world: "maplellion", mode: "daily" },
    {
      fetchFn: fakeFetch,
      location: liveLoc,
      navigator: {},
      window: {},
      storage,
      root: liveRoot,
    },
  );
  assert.equal(calls.length, 0);

  setOptOut(false, storage);
  assert.equal(storage.getItem(OPT_OUT_KEY), null);
  assert.equal(
    getAnalyticsStatus({ navigator: {}, window: {}, storage }),
    "enabled",
  );

  resetVisitForTests();
  await recordVisit({
    fetchFn: fakeFetch,
    location: liveLoc,
    navigator: {},
    window: {},
    storage,
    root: liveRoot,
  });
  // Second recordVisit in the same session is a no-op.
  await recordVisit({
    fetchFn: fakeFetch,
    location: liveLoc,
    navigator: {},
    window: {},
    storage,
    root: liveRoot,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://krillport.pages.dev/api/event");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(calls[0].init.keepalive, true);
  assert.equal(calls[0].init.body, '{"type":"visit"}');
});
