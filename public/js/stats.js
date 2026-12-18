export const OPT_OUT_KEY = "krillport.analytics";
export const ANALYTICS_HOSTS = new Set(["krillport.pages.dev"]);

const DEFAULT_ROOT = new URL("../", import.meta.url);
let visitSent = false;

/**
 * Return true when running locally or from a non-HTTP origin.
 * @param {Location | { protocol?: string; hostname?: string }} [loc]
 * @returns {boolean}
 */
export function isLocalHost(loc = globalThis.location) {
  if (!loc) return true;
  if (loc.protocol !== "http:" && loc.protocol !== "https:") return true;
  const host = String(loc.hostname ?? "").toLowerCase();
  return (
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost")
  );
}

/**
 * Return true when running over HTTPS on a host configured for live analytics.
 * @param {Location | { protocol?: string; hostname?: string }} [loc]
 * @param {Set<string>} [hosts]
 * @returns {boolean}
 */
export function isAnalyticsEnabledHost(
  loc = globalThis.location,
  hosts = ANALYTICS_HOSTS,
) {
  if (!loc || loc.protocol !== "https:") return false;
  const host = String(loc.hostname ?? "").toLowerCase();
  return hosts.has(host);
}

/**
 * Return true when the browser sends Global Privacy Control or Do Not Track.
 * @param {Navigator} [nav]
 * @param {Window} [win]
 * @returns {boolean}
 */
export function browserSignalsOptOut(
  nav = globalThis.navigator,
  win = globalThis,
) {
  if (nav?.globalPrivacyControl === true) return true;
  const dnt = nav?.doNotTrack ?? win?.doNotTrack ?? nav?.msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

/**
 * Return true when the visitor has opted out in this browser.
 * @param {Storage} [storage]
 * @returns {boolean}
 */
export function isOptedOut(storage = safeStorage()) {
  try {
    return storage?.getItem(OPT_OUT_KEY) === "off";
  } catch {
    return false;
  }
}

/**
 * Persist or clear the local opt-out flag without storing anything when enabled.
 * @param {boolean} optedOut
 * @param {Storage} [storage]
 */
export function setOptOut(optedOut, storage = safeStorage()) {
  try {
    if (!storage) return;
    if (optedOut) storage.setItem(OPT_OUT_KEY, "off");
    else storage.removeItem(OPT_OUT_KEY);
  } catch {
    /* Ignore storage access errors in restricted browsing modes. */
  }
}

/**
 * Describe whether anonymous analytics are active for this browser.
 * @param {{ navigator?: Navigator; window?: Window; storage?: Storage }} [env]
 * @returns {"browser-disabled" | "opted-out" | "enabled"}
 */
export function getAnalyticsStatus({
  navigator: nav = globalThis.navigator,
  window: win = globalThis,
  storage = safeStorage(),
} = {}) {
  if (browserSignalsOptOut(nav, win)) return "browser-disabled";
  if (isOptedOut(storage)) return "opted-out";
  return "enabled";
}

function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

/**
 * Post an anonymous event to the first-party endpoint if permitted.
 * @param {{ type: "visit" | "play" | "complete"; world?: string; mode?: string }} payload
 * @param {{
 *   fetchFn?: typeof fetch;
 *   location?: Location;
 *   navigator?: Navigator;
 *   window?: Window;
 *   storage?: Storage;
 *   root?: URL | string;
 * }} [opts]
 * @returns {Promise<void> | undefined}
 */
export function sendEvent(
  payload,
  {
    fetchFn = globalThis.fetch,
    location: loc = globalThis.location,
    hosts = ANALYTICS_HOSTS,
    navigator: nav = globalThis.navigator,
    window: win = globalThis,
    storage = safeStorage(),
    root = DEFAULT_ROOT,
  } = {},
) {
  if (typeof fetchFn !== "function") return;
  if (!isAnalyticsEnabledHost(loc, hosts)) return;
  if (getAnalyticsStatus({ navigator: nav, window: win, storage }) !== "enabled")
    return;

  const url = new URL("api/event", root);
  try {
    return Promise.resolve(
      fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
        credentials: "omit",
      }),
    ).catch(() => {});
  } catch {
    return undefined;
  }
}

export function recordVisit(opts) {
  if (visitSent) return;
  const pending = sendEvent({ type: "visit" }, opts);
  if (pending) visitSent = true;
  return pending;
}

export function recordPlay(world, mode, opts) {
  return sendEvent({ type: "play", world, mode }, opts);
}

export function recordComplete(world, mode, opts) {
  return sendEvent({ type: "complete", world, mode }, opts);
}

export function resetVisitForTests() {
  visitSent = false;
}
