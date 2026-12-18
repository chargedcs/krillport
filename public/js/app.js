import { drawScene } from "./art.js";
import {
  activeVersion,
  createRun,
  dailyDaysLeft,
  answer,
  judge,
  suggest,
  next,
} from "./game.js";
import { worlds, tiers } from "./worlds.js";
import {
  getAnalyticsStatus,
  isAnalyticsEnabledHost,
  setOptOut,
  recordVisit,
  recordPlay,
  recordComplete,
} from "./stats.js";
const analyticsEnabled = isAnalyticsEnabledHost();

const $ = (id) => document.getElementById(id);
const app = $("app"),
  canvas = $("scene"),
  dialogue = $("dialogue");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const APP_ROOT = new URL("../", import.meta.url);
const worldUrl = (id = "") => new URL(id ? id + "/" : "", APP_ROOT).pathname;
const dateKey = () => new Date().toISOString().slice(0, 10);
const banks = new Map();
const practiceHistory = new Map();
const practiceKey = (id) => "krillport.practice." + id;
function seenPrompts(id) {
  const history = practiceHistory.get(id) ?? read(practiceKey(id));
  return Array.isArray(history) ? history : [];
}
let worldId,
  world,
  pack,
  run,
  version,
  routeNumber = 0,
  trip = null,
  shownProgress = 0,
  lastFrame = -100;
let sound = false,
  audio;
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* The current tab still plays if storage is full or disabled. */
  }
}
const runKey = (id, day) => "krillport.daily." + id + "." + day;
const total = () => run?.results.reduce((n, r) => n + r.score, 0) ?? 0;
async function dailyLock(key, work) {
  if (navigator.locks) return navigator.locks.request(key, work);
  return work();
}
async function transition(change) {
  const initial = run,
    ticket = routeNumber;
  if (initial.mode === "unlimited") {
    run = change(initial);
    return run !== initial;
  }
  const key = runKey(initial.world, initial.day);
  return dailyLock(key, () => {
    if (ticket !== routeNumber || !run) return false;
    const latest = read(key) ?? initial;
    if (
      latest.phase !== initial.phase ||
      latest.results.length !== initial.results.length
    ) {
      run = latest;
      renderRun();
      return false;
    }
    run = change(latest);
    if (run === latest) return false;
    save(key, run);
    return true;
  });
}
function tone(freq, duration = 0.1) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.028, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(t + duration);
  } catch {}
}
function audioLabel() {
  const b = $("audio");
  b.setAttribute("aria-label", sound ? "Turn sound off" : "Turn sound on");
  b.setAttribute("aria-pressed", String(sound));
  b.textContent = sound ? "♫" : "♪";
}
sound = read("krillport.sound") === true;
audioLabel();
$("audio").onclick = () => {
  sound = !sound;
  save("krillport.sound", sound);
  audioLabel();
  tone(440);
};
function modal(title, html) {
  $("dialogue-title").textContent = title;
  $("dialogue-body").innerHTML = html;
  if (!dialogue.open) dialogue.showModal();
}
$("close").onclick = () => dialogue.close();
dialogue.onclick = (e) => {
  if (e.target === dialogue) {
    const r = dialogue.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialogue.close();
  }
};
$("repo").onclick = () =>
  modal(
    "Source code",
    '<ul><li>Repository · <a target="_blank" rel="noopener noreferrer" href="https://worktree.ca/charged/krillport">worktree.ca/charged/krillport</a></li><li>GitHub mirror · <a target="_blank" rel="noopener noreferrer" href="https://github.com/chargedcs/krillport">github.com/chargedcs/krillport</a></li></ul><p>Krillport’s original code and pixel art are dedicated to the public domain under the Unlicense.</p>',
  );
$("help").onclick = () =>
  modal(
    "How to play",
    "<p>Pick a world and name one thing that fits each prompt. You have 25 seconds. If a guess isn’t recognized, try another before time runs out. Confirm a spelling suggestion by submitting again. An uncommon answer takes you farther through the scene.</p><p>Play seven prompts for up to 700 points. Each prompt has one handpicked 100-point gem. The 15-point tier is for a familiar answer that sounds obscure.</p><p>Daily gives everyone the same run in that world until midnight UTC. Unlimited shows unseen prompts first.</p>" +
      (analyticsEnabled
        ? '<p>The live site keeps anonymous, cookieless visit and play counts. <button type="button" class="privacy-link" data-privacy>Privacy &amp; opt-out</button></p>'
        : ""),
  );
const privacyFooter = () =>
  analyticsEnabled
    ? '<p class="privacy-note"><span>Anonymous, cookieless visit &amp; play counts · <button type="button" class="privacy-link" data-privacy>Privacy</button></span></p>'
    : "";
function openPrivacy() {
  const status = getAnalyticsStatus();
  let control;
  if (status === "browser-disabled") {
    control =
      "<p>Your browser’s privacy signal (Global Privacy Control or Do Not Track) is enabled, so anonymous counts are turned off.</p>";
  } else if (status === "opted-out") {
    control =
      '<p>Anonymous counts are currently off for this browser.</p><p class="privacy-control"><button type="button" id="privacy-toggle" class="action">Turn on anonymous counts</button></p>';
  } else {
    control =
      '<p>Anonymous counts are currently on for this browser.</p><p class="privacy-control"><button type="button" id="privacy-toggle" class="action">Turn off anonymous counts</button></p>';
  }
  modal(
    "Privacy",
    "<p>Krillport does not use cookies, accounts, ad trackers, or third-party analytics.</p>" +
      "<p>To see how the live site is used, it counts anonymous daily visits, which worlds and modes are started, and how many runs are completed.</p>" +
      "<p>No IP addresses, browser fingerprints, typed answers, or scores are stored. Daily deduplication uses a one-way cryptographic hash with an ephemeral salt that is deleted after midnight UTC, leaving only aggregate daily totals.</p>" +
      "<p>Your Daily progress, Unlimited question history, and sound setting stay solely in your browser’s local storage.</p>" +
      control,
  );
  const toggle = $("privacy-toggle");
  if (toggle) {
    toggle.onclick = () => {
      const nextOptOut = status === "enabled";
      setOptOut(nextOptOut);
      if (!nextOptOut) recordVisit();
      openPrivacy();
    };
  }
}
function sourceLink(s) {
  return s && /^https?:\/\//i.test(s.url)
    ? '<a target="_blank" rel="noopener noreferrer" href="' +
        escape(s.url) +
        '">' +
        escape(s.name) +
        "</a>"
    : "";
}
$("sources").onclick = () => {
  if (pack)
    modal(
      world.name + " sources",
      "<ul>" +
        pack.sources.map((s) => "<li>" + sourceLink(s) + "</li>").join("") +
        "</ul><p>Answers are scored against a bundled edition. Each reveal lists its source and how that prompt was ranked.</p>",
    );
};
async function json(url) {
  const res = await fetch(new URL(url, APP_ROOT), {
    cache: "no-cache",
  });
  if (!res.ok) throw Error("Could not load " + url);
  return res.json();
}
async function loadBank(file) {
  if (!/^[A-Za-z0-9_.-]+\.json$/.test(file))
    throw Error("Invalid bank filename");
  if (!banks.has(file)) banks.set(file, await json("packs/" + file));
  return banks.get(file);
}
async function loadWorldPack(id, day, mode, pinnedFile = null) {
  if (pinnedFile) {
    const bank = await loadBank(pinnedFile);
    const found = bank.find((p) => p.id === id);
    if (!found) throw Error("Missing world");
    return { file: pinnedFile, pack: found };
  }
  const m = await json("packs/index.json");
  const primary =
    mode === "unlimited" ? m.versions.at(-1) : activeVersion(m.versions, day);
  if (!primary) throw Error("No active edition");
  let file = primary.file;
  let bank = await loadBank(file);
  let found = bank.find((p) => p.id === id);
  if (!found && m.versions.at(-1) && m.versions.at(-1).file !== file) {
    file = m.versions.at(-1).file;
    bank = await loadBank(file);
    found = bank.find((p) => p.id === id);
  }
  if (!found) throw Error("Missing world");
  return { file, pack: found };
}
function hub(ticket) {
  app.innerHTML =
    '<section class="hub"><div class="mast"><h1>KRILLPORT</h1><p>Rare-answer arcade</p></div><div class="harbour-board"><div class="board-head"><h2>Choose your world</h2><small>DAILY + UNLIMITED</small></div><div class="cards">' +
    Object.entries(worlds)
      .map(
        ([id, w]) =>
          '<a class="card" href="' +
          worldUrl(id) +
          '" style="--a:' +
          w.colour +
          '"><canvas data-world="' +
          id +
          '" aria-hidden="true"></canvas><div class="card-label"><div class="card-meta"><small>' +
          escape(w.topic) +
          '</small><span class="badge" data-days="' +
          id +
          '"></span></div><strong>' +
          escape(w.name) +
          '</strong><span class="arrow" aria-hidden="true">▸</span></div></a>',
      )
      .join("") +
    "</div></div>" +
    privacyFooter() +
    "</section>";
  drawCards();
  void updateHubDays(ticket);
}
async function updateHubDays(ticket) {
  try {
    const m = await json("packs/index.json");
    const latest = m.versions.at(-1);
    if (!latest) return;
    const bank = await loadBank(latest.file);
    if (ticket !== routeNumber) return;
    const today = dateKey();
    for (const p of bank) {
      const el = app.querySelector('[data-days="' + p.id + '"]');
      if (!el) continue;
      const left = dailyDaysLeft(p, today);
      el.textContent = left + (left === 1 ? " day left" : " days left");
      el.title =
        left +
        " fresh " +
        (left === 1 ? "daily" : "dailies") +
        " left before this world cycles (" +
        p.prompts.length +
        " prompts)";
    }
  } catch {}
}
function drawCards() {
  for (const c of app.querySelectorAll(".card canvas"))
    drawScene(c, c.dataset.world, 0.42, 0);
}
window.addEventListener("resize", () => {
  drawCards();
  lastFrame = -100;
});
function intro() {
  const daily = read(runKey(pack.id, dateKey()));
  const left = dailyDaysLeft(pack, dateKey());
  const meta =
    pack.prompts.length +
    " prompts · " +
    left +
    (left === 1 ? " fresh daily left" : " fresh dailies left");
  app.innerHTML =
    '<section class="centre"><div class="world-intro panel"><div class="topic">' +
    escape(world.topic) +
    '</div><h1 class="title">' +
    escape(world.name) +
    "</h1><p>" +
    escape(world.route) +
    '</p><p class="world-meta">' +
    escape(meta) +
    '</p><div class="buttons"><button class="action primary" id="daily">' +
    (daily?.phase === "done"
      ? "Daily results"
      : daily
        ? "Resume daily"
        : "Daily run") +
    '</button><button class="action" id="unlimited">Unlimited ∞</button></div></div>' +
    privacyFooter() +
    "</section>";
  $("daily").onclick = () => launch("daily");
  $("unlimited").onclick = () => launch("unlimited");
}
function resolveWorldId() {
  if (location.hash.length > 1) {
    const raw = location.hash.slice(1);
    const mapped = raw === "tickrillion" ? "clutchillion" : raw;
    const valid = Object.hasOwn(worlds, mapped) ? mapped : "";
    history.replaceState({}, "", worldUrl(valid));
    return valid;
  }
  const base = APP_ROOT.pathname;
  const rel = location.pathname.startsWith(base)
    ? location.pathname.slice(base.length)
    : location.pathname.replace(/^\/+/, "");
  const seg = rel.replace(/\/+$/, "").split("/")[0];
  if (seg === "tickrillion") {
    history.replaceState({}, "", worldUrl("clutchillion"));
    return "clutchillion";
  }
  return seg;
}
async function route() {
  const ticket = ++routeNumber,
    id = resolveWorldId();
  if (dialogue.open) dialogue.close();
  trip = null;
  run = null;
  pack = null;
  world = Object.hasOwn(worlds, id) ? worlds[id] : null;
  worldId = world ? id : null;
  shownProgress = 0;
  lastFrame = -100;
  const accent = world?.colour ?? "#84f0ef";
  document.documentElement.style.setProperty("--a", accent);
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.content = world?.colour ?? "#071626";
  $("sources").hidden = true;
  document.title = world
    ? world.name + " · " + world.topic + " · Krillport"
    : "Krillport · Rare-answer arcade";
  window.scrollTo(0, 0);
  if (!world) {
    hub(ticket);
    return;
  }
  app.innerHTML =
    '<div class="centre"><p class="panel">Opening ' +
    escape(world.name) +
    "…</p></div>";
  try {
    const loaded = await loadWorldPack(id, dateKey(), "unlimited");
    if (ticket !== routeNumber) return;
    version = loaded.file;
    pack = loaded.pack;
    $("sources").hidden = false;
    intro();
  } catch {
    if (ticket === routeNumber) errorScreen();
  }
}
function errorScreen() {
  app.innerHTML =
    '<section class="centre"><div class="panel"><h2>Couldn’t open the answer bank</h2><p class="hint">Check the connection to your Krillport server.</p><div class="buttons"><button class="action" id="retry">Retry</button><a href="' +
    worldUrl() +
    '">Return to harbour</a></div></div></section>';
  $("retry").onclick = route;
}
async function launch(mode) {
  const ticket = ++routeNumber,
    id = pack.id,
    day = dateKey();
  const saved = mode === "daily" ? read(runKey(id, day)) : null;
  try {
    const loaded = await loadWorldPack(id, day, mode, saved?.version ?? null);
    if (ticket !== routeNumber) return;
    version = loaded.file;
    pack = loaded.pack;
    let startedNew = false;
    if (mode === "daily") {
      const key = runKey(id, day);
      await dailyLock(key, () => {
        if (ticket !== routeNumber) return;
        const existing = read(key);
        if (existing) {
          run = existing;
        } else {
          run = createRun(pack, mode, day, version, Date.now());
          startedNew = true;
        }
        save(key, run);
      });
    } else {
      run = createRun(pack, mode, day, version, Date.now(), seenPrompts(id));
      startedNew = true;
    }
    if (ticket !== routeNumber) return;
    if (startedNew) recordPlay(id, mode);
    tone(294);
    renderRun();
  } catch {
    if (ticket === routeNumber) errorScreen();
  }
}
function currentPrompt() {
  const index =
    run.phase === "ask"
      ? run.results.length
      : Math.max(0, run.results.length - 1);
  return pack.prompts.find((p) => p.id === run.ids[index]);
}
function tierName(score) {
  return score ? world.tiers[tiers.indexOf(score)] : "Miss";
}
function hud() {
  const index = Math.min(7, run.results.length + (run.phase === "ask" ? 1 : 0));
  return (
    '<div class="hud"><div><small>' +
    escape(run.mode) +
    " · " +
    index +
    "/7</small><b>" +
    escape(world.name) +
    '</b></div><div class="steps" aria-hidden="true">' +
    run.ids
      .map(
        (_, i) =>
          '<i class="' +
          (i < run.results.length
            ? "past"
            : i === run.results.length
              ? "now"
              : "") +
          '"></i>',
      )
      .join("") +
    '</div><div class="distance"><small>' +
    escape(world.unit) +
    '</small><b id="distance">' +
    Math.round(shownProgress * 7000) +
    "</b></div><div><small>Score</small><b>" +
    total() +
    "</b></div></div>"
  );
}
function renderRun() {
  trip = null;
  shownProgress = total() / 700;
  if (run.phase === "done") {
    recap();
    return;
  }
  if (run.phase === "reveal") {
    reveal();
    return;
  }
  if (Date.now() >= run.deadline) {
    submitGuess("");
    return;
  }
  const prompt = currentPrompt();
  if (run.mode === "unlimited") {
    const history = seenPrompts(pack.id).filter(
      (id) => id !== prompt.id && pack.prompts.some((p) => p.id === id),
    );
    history.push(prompt.id);
    practiceHistory.set(pack.id, history);
    save(practiceKey(pack.id), history);
  }
  app.innerHTML =
    '<section class="play">' +
    hud() +
    '<div class="question panel"><div class="overline">Prompt ' +
    (run.results.length + 1) +
    " of 7</div><h2>" +
    escape(prompt.text) +
    '</h2></div><div class="answerbar"><p id="answer-feedback" class="answer-feedback" role="status"></p><form><span class="clock" id="clock">25</span><input id="guess" aria-label="Your answer" aria-describedby="answer-feedback" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="160" placeholder="Your answer…"><button class="action primary">Enter ▸</button></form><div class="timerline" id="timerline"></div></div></section>';
  app.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if ($("guess").value.trim()) submitGuess($("guess").value);
  };
  $("guess").oninput = () => {
    $("answer-feedback").innerHTML = "";
  };
  $("guess").focus({ preventScroll: true });
  tickClock();
}
function tickClock() {
  if (run?.phase !== "ask") return;
  const left = run.deadline - Date.now();
  if (left <= 0) {
    submitGuess("");
    return;
  }
  const c = $("clock");
  if (c) {
    c.textContent = Math.ceil(left / 1000);
    $("timerline").style.transform =
      "scaleX(" + Math.min(1, left / 25000) + ")";
  }
}
async function submitGuess(input) {
  if (run?.phase !== "ask") return;
  const prev = total(),
    submittedAt = Date.now();
  if (submittedAt < run.deadline) {
    const entries = currentPrompt().answers;
    if (!judge(entries, input, { exact: true })) {
      const correction = judge(entries, input);
      const feedback = $("answer-feedback");
      const field = $("guess");
      if (correction) {
        feedback.textContent =
          "Did you mean “" +
          correction.name +
          "”? Submit again to confirm, or edit it.";
        field.value = correction.name;
        field.focus({ preventScroll: true });
        return;
      }
      const near = suggest(entries, input, 3);
      if (near.length) {
        feedback.innerHTML =
          "Did you mean: " +
          near
            .map(
              (a) =>
                '<button type="button" class="suggest-btn" data-pick="' +
                escape(a.name) +
                '">' +
                escape(a.name) +
                "</button>",
            )
            .join(" ");
        for (const btn of feedback.querySelectorAll(".suggest-btn")) {
          btn.onclick = () => {
            field.value = btn.dataset.pick;
            feedback.textContent =
              "Selected “" +
              btn.dataset.pick +
              "”. Press Enter to submit.";
            field.focus({ preventScroll: true });
          };
        }
        field.focus({ preventScroll: true });
        return;
      }
      feedback.textContent = "Answer not found. Try another.";
      field.focus({ preventScroll: true });
      field.select();
      return;
    }
  }
  if (!(await transition((r) => answer(r, pack, input, submittedAt)))) return;
  if (!run) return;
  if (run.results.length === 7) recordComplete(run.world, run.mode);
  const r = run.results.at(-1);
  tone(r.score ? 220 + r.score * 3 : 108, 0.18);
  if (reduced.matches) {
    renderRun();
    return;
  }
  trip = {
    start: performance.now(),
    from: prev / 700,
    to: total() / 700,
    points: r.score,
    duration: r.score ? 1650 : 600,
  };
  app.innerHTML =
    '<section class="play">' +
    hud() +
    '<div class="journey"><span>' +
    escape(r.guess || "Time’s up") +
    '</span><small id="marker"></small></div></section>';
}
function provenance(index) {
  const p = pack.prompts.find((p) => p.id === run.ids[index]),
    r = run.results[index];
  const src = pack.sources.find((s) => s.id === (r.source ?? p.source));
  const gem = p.answers.find((a) => a.score === 100);
  modal(
    "Behind the score",
    "<p>" +
      escape(p.text) +
      "</p><p>" +
      escape(p.method) +
      "</p><p>Answer source · " +
      sourceLink(src) +
      "</p><p>100-point gem · " +
      escape(gem?.name) +
      "</p>" +
      (run.phase === "done"
        ? "<details><summary>Browse accepted answers (" +
          p.answers.length +
          ")</summary><ul>" +
          p.answers
            .toSorted(
              (a, b) => b.score - a.score || a.name.localeCompare(b.name),
            )
            .map((a) => "<li>" + escape(a.name) + " · " + a.score + "</li>")
            .join("") +
          "</ul></details>"
        : ""),
  );
}
function reveal() {
  const i = run.results.length - 1,
    r = run.results[i];
  app.innerHTML =
    '<section class="play">' +
    hud() +
    '<div class="result panel"><div class="overline">' +
    escape(tierName(r.score)) +
    "</div><h2>" +
    escape(r.name || r.guess || (r.timeout ? "Time’s up" : "No answer")) +
    "</h2><strong>+" +
    r.score +
    ' points</strong> <span class="hint">· ' +
    r.score * 10 +
    " " +
    escape(world.unit) +
    '</span><div class="ladder">' +
    tiers
      .map(
        (s, j) =>
          '<span class="' +
          (s === r.score ? "lit" : "") +
          '">' +
          escape(world.tiers[j]) +
          " " +
          s +
          "</span>",
      )
      .join("") +
    '</div><div class="buttons"><button id="next" class="action primary">' +
    (i === 6 ? "See results" : "Continue ▸") +
    '</button><button id="why" class="small-link">Behind the score</button></div></div></section>';
  $("why").onclick = () => provenance(i);
  $("next").onclick = async () => {
    if (await transition((r) => next(r, Date.now()))) {
      tone(330);
      renderRun();
    }
  };
  $("next").focus({ preventScroll: true });
}
function recap() {
  app.innerHTML =
    '<section class="centre"><div class="panel recap"><div class="overline">' +
    escape(world.name) +
    " · " +
    escape(run.mode) +
    "</div><h2>" +
    total() +
    " / 700</h2>" +
    run.results
      .map(
        (r, i) =>
          '<div class="recap-line"><small>' +
          escape(pack.prompts.find((p) => p.id === run.ids[i]).text) +
          "</small><span>" +
          escape(r.name || r.guess || "Time’s up") +
          '</span><button data-detail="' +
          i +
          '" aria-label="View score details for round ' +
          (i + 1) +
          '">+' +
          r.score +
          "</button></div>",
      )
      .join("") +
    '<div class="buttons"><button id="again" class="action primary">Play unlimited ∞</button><a href="' +
    worldUrl() +
    '" class="action">Harbour</a></div></div></section>';
  $("again").onclick = () => launch("unlimited");
  for (const b of app.querySelectorAll("[data-detail]"))
    b.onclick = () => provenance(Number(b.dataset.detail));
}
function frame(t) {
  if (trip) {
    const f = Math.min(1, (t - trip.start) / trip.duration);
    shownProgress = trip.from + (trip.to - trip.from) * (1 - (1 - f) ** 2);
    const distance = $("distance");
    if (distance) distance.textContent = Math.round(shownProgress * 7000);
    const mark = tiers.findLastIndex((x) => x <= trip.points * f);
    const m = $("marker");
    if (m)
      m.parentElement.style.transform =
        "translateY(" + Math.round((0.5 - f) * 80) + "px)";
    if (m)
      m.textContent =
        mark < 0 ? "· · ·" : world.tiers[mark] + " · " + tiers[mark];
    if (f >= 1) {
      trip = null;
      renderRun();
    }
  }
  if (t - lastFrame >= (reduced.matches ? 300 : 60)) {
    drawScene(
      canvas,
      worldId ?? "harbour",
      shownProgress,
      reduced.matches ? 0 : t / 1000,
    );
    lastFrame = t;
  }
  requestAnimationFrame(frame);
}
window.addEventListener("storage", (e) => {
  if (
    run?.mode === "daily" &&
    e.key === runKey(run.world, run.day) &&
    e.newValue
  ) {
    const v = read(e.key);
    if (
      v?.version === version &&
      (v.phase !== run.phase ||
        v.results.length !== run.results.length ||
        v.deadline !== run.deadline)
    ) {
      run = v;
      renderRun();
    }
  }
});
document.addEventListener("click", (e) => {
  const privacyTrigger = e.target.closest("[data-privacy]");
  if (privacyTrigger) {
    e.preventDefault();
    openPrivacy();
    return;
  }
  if (
    e.defaultPrevented ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey
  )
    return;
  const link = e.target.closest("a[href]");
  if (!link || link.target) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return;
  const base = APP_ROOT.pathname;
  if (!url.pathname.startsWith(base)) return;
  const seg = url.pathname.slice(base.length).replace(/\/+$/, "");
  if (seg === "" || Object.hasOwn(worlds, seg) || seg === "tickrillion") {
    e.preventDefault();
    const target = worldUrl(
      seg === "tickrillion" ? "clutchillion" : seg,
    );
    if (location.pathname !== target || location.hash)
      history.pushState({}, "", target);
    route();
  }
});
window.addEventListener("popstate", route);
window.addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tickClock();
});
setInterval(tickClock, 125);
route();
recordVisit();
requestAnimationFrame(frame);
