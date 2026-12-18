import { worlds } from "../../public/js/worlds.js";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 512;
const encoder = new TextEncoder();

const BOT_UA_RE =
  /bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptime|preview|facebookexternalhit|twitterbot|discordbot|slackbot|whatsapp|telegrambot|bytespider|gptbot|claudebot|anthropic|python-requests|curl\/|wget\/|go-http-client|libwww-perl|scrapy|axios\//i;

const UPSERT_SQL = `INSERT INTO daily_totals (
  day, world, mode, unique_visitors, games_started, games_completed
) VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(day, world, mode) DO UPDATE SET
  unique_visitors = unique_visitors + excluded.unique_visitors,
  games_started = games_started + excluded.games_started,
  games_completed = games_completed + excluded.games_completed`;

const statusResponse = (status, extraHeaders = {}) =>
  new Response(null, { status, headers: { ...NO_STORE, ...extraHeaders } });

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function dailyVisitorToken(salt, ip, ua) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${ip}\0${ua}`),
  );
  return toHex(new Uint8Array(sig).subarray(0, 8));
}

async function ensureDailySalt(db, day) {
  let row = await db
    .prepare("SELECT salt FROM daily_salt WHERE day = ?")
    .bind(day)
    .first();
  if (row?.salt) return row.salt;

  const freshSalt = toHex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db
      .prepare("INSERT OR IGNORE INTO daily_salt (day, salt) VALUES (?, ?)")
      .bind(day, freshSalt),
    db.prepare("DELETE FROM daily_salt WHERE day < ?").bind(day),
    db.prepare("DELETE FROM daily_seen WHERE day < ?").bind(day),
  ]);

  row = await db
    .prepare("SELECT salt FROM daily_salt WHERE day = ?")
    .bind(day)
    .first();
  return row?.salt ?? freshSalt;
}

async function markSeen(db, day, token, scopes) {
  const results = await db.batch(
    scopes.map((scope) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO daily_seen (day, scope, token) VALUES (?, ?, ?)",
        )
        .bind(day, scope, token),
    ),
  );
  const seen = {};
  scopes.forEach((scope, index) => {
    seen[scope] = results[index]?.meta?.changes === 1 ? 1 : 0;
  });
  return seen;
}

/**
 * Handle an incoming analytics event request without storing PII or setting cookies.
 * @param {Request} request
 * @param {{ STATS_DB?: D1Database }} env
 * @param {Date} [now]
 * @returns {Promise<Response>}
 */
export async function handleEvent(request, env, now = new Date()) {
  if (request.method !== "POST") {
    return statusResponse(405, { Allow: "POST" });
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return statusResponse(403);
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return statusResponse(403);
      }
    } catch {
      return statusResponse(403);
    }
  }

  if (
    request.headers.get("sec-gpc") === "1" ||
    request.headers.get("dnt") === "1"
  ) {
    return statusResponse(204);
  }

  const ua = request.headers.get("user-agent") ?? "";
  if (!ua.trim() || BOT_UA_RE.test(ua)) {
    return statusResponse(204);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return statusResponse(413);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return statusResponse(400);
  }
  if (encoder.encode(raw).length > MAX_BODY_BYTES) {
    return statusResponse(413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return statusResponse(400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return statusResponse(400);
  }

  const { type, world, mode } = body;
  if (type !== "visit" && type !== "play" && type !== "complete") {
    return statusResponse(400);
  }
  if (type === "play" || type === "complete") {
    if (
      typeof world !== "string" ||
      !Object.hasOwn(worlds, world) ||
      (mode !== "daily" && mode !== "unlimited")
    ) {
      return statusResponse(400);
    }
  }

  const db = env?.STATS_DB;
  if (!db) {
    return statusResponse(204);
  }

  try {
    const day = now.toISOString().slice(0, 10);
    const salt = await ensureDailySalt(db, day);
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const token = await dailyVisitorToken(salt, ip, ua);

    if (type === "visit") {
      const seen = await markSeen(db, day, token, ["site"]);
      if (seen.site === 1) {
        await db.prepare(UPSERT_SQL).bind(day, "", "", 1, 0, 0).run();
      }
      return statusResponse(204);
    }

    const worldScope = `world:${world}`;
    const modeScope = `mode:${world}:${mode}`;
    const seen = await markSeen(db, day, token, [
      "site",
      "played",
      worldScope,
      modeScope,
    ]);

    const started = type === "play" ? 1 : 0;
    const completed = type === "complete" ? 1 : 0;
    const upserts = [];

    if (seen.site === 1) {
      upserts.push(db.prepare(UPSERT_SQL).bind(day, "", "", 1, 0, 0));
    }
    upserts.push(
      db
        .prepare(UPSERT_SQL)
        .bind(day, "_any", "", seen.played, started, completed),
    );
    if (seen[worldScope] === 1) {
      upserts.push(db.prepare(UPSERT_SQL).bind(day, world, "", 1, 0, 0));
    }
    upserts.push(
      db
        .prepare(UPSERT_SQL)
        .bind(day, world, mode, seen[modeScope], started, completed),
    );

    await db.batch(upserts);
  } catch {
    // Never disrupt gameplay if analytics storage is temporarily unavailable.
  }

  return statusResponse(204);
}

export function onRequest(context) {
  return handleEvent(context.request, context.env);
}
