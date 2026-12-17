export const normalize = (text) =>
  String(text)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("+", "plus")
    .replace(/[^\p{L}\p{N}]/gu, "");
export function activeVersion(versions, day) {
  return versions.filter((v) => v.from <= day).at(-1);
}
function seeded(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const DAILY_EPOCH = Math.floor(Date.parse("2026-12-17T00:00:00Z") / 86400000);
export function dailyDaysLeft(pack, day) {
  const slots = Math.max(1, Math.floor(pack.prompts.length / 7));
  const dayIndex = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);
  const offset = dayIndex - DAILY_EPOCH;
  if (offset <= 0) return slots;
  const dayInCycle = offset % slots;
  return slots - dayInCycle;
}
export function deal(pack, seed, history = []) {
  const prompts = [...pack.prompts];
  if (prompts.length < 7) throw Error("A world needs at least seven prompts.");
  const dailyMatch =
    typeof seed === "string" && history.length === 0
      ? /^(.+)\|(\d{4}-\d{2}-\d{2})$/.exec(seed)
      : null;
  if (dailyMatch) {
    const dayIndex = Math.floor(
      Date.parse(dailyMatch[2] + "T00:00:00Z") / 86400000,
    );
    const slots = Math.floor(prompts.length / 7);
    const offset = dayIndex - DAILY_EPOCH;
    const cycle = Math.floor(offset / slots);
    const dayInCycle = ((offset % slots) + slots) % slots;
    const rng = seeded(dailyMatch[1] + "|cycle|" + cycle);
    for (let i = prompts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [prompts[i], prompts[j]] = [prompts[j], prompts[i]];
    }
    const remaining = prompts;
    const schedule = [];
    for (let d = 0; d < slots; d++) {
      const picked = [];
      const dayGroups = new Set();
      for (let i = 0; i < remaining.length && picked.length < 7; i++) {
        const group = remaining[i].group ?? remaining[i].id;
        if (!dayGroups.has(group)) {
          dayGroups.add(group);
          picked.push(remaining.splice(i, 1)[0].id);
          i--;
        }
      }
      while (picked.length < 7 && remaining.length)
        picked.push(remaining.shift().id);
      schedule.push(picked);
    }
    return schedule[dayInCycle];
  }
  const rng = seed ? seeded(seed) : Math.random;
  for (let i = prompts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [prompts[i], prompts[j]] = [prompts[j], prompts[i]];
  }
  const seen = new Map(history.map((id, rank) => [id, rank]));
  const fresh = prompts.filter((p) => !seen.has(p.id));
  const old = prompts
    .filter((p) => seen.has(p.id))
    .sort((a, b) => seen.get(a.id) - seen.get(b.id));
  const groups = new Set();
  function spread(pool) {
    const primary = [],
      related = [];
    for (const prompt of pool) {
      const group = prompt.group ?? prompt.id;
      (groups.has(group) ? related : primary).push(prompt.id);
      groups.add(group);
    }
    return [...primary, ...related];
  }
  return [...spread(fresh), ...spread(old)].slice(0, 7);
}
// Permit one insertion, deletion, substitution or adjacent transposition.
function oneSlip(a, b) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5)
    return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length
      ? a.slice(i + 1) === b.slice(i)
      : b.slice(i + 1) === a.slice(i);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
// Adjacent swaps count as one edit, as do missing or mistyped letters.
function spellingDistance(a, b, limit) {
  if (oneSlip(a, b)) return 1;
  if (
    limit < 2 ||
    Math.min(a.length, b.length) < 7 ||
    Math.abs(a.length - b.length) > 2
  )
    return Infinity;
  let older,
    previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        previous[j] + 1,
        row[j - 1] + 1,
        previous[j - 1] + (a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    if (Math.min(...row) > limit) return Infinity;
    older = previous;
    previous = row;
  }
  return previous[b.length];
}
export function judge(answers, input, { exact = false } = {}) {
  const guess = normalize(input);
  if (!guess) return null;
  const near = new Set();
  let best = guess.length >= 8 ? 2 : 1;
  for (const answer of answers) {
    for (const label of [answer.name, ...(answer.aliases ?? [])]) {
      const key = normalize(label);
      if (key === guess) return answer;
      if (
        exact ||
        Math.abs(guess.length - key.length) > best ||
        guess.length > 100
      )
        continue;
      const distance = spellingDistance(guess, key, best);
      if (distance > best) continue;
      if (distance < best) {
        near.clear();
        best = distance;
      }
      near.add(answer);
    }
  }
  return near.size === 1 ? near.values().next().value : null;
}
export function createRun(pack, mode, day, version, now, history = []) {
  return {
    world: pack.id,
    mode,
    day,
    version,
    ids: deal(pack, mode === "daily" ? pack.id + "|" + day : null, history),
    results: [],
    phase: "ask",
    deadline: now + 25000,
  };
}
export function answer(run, pack, input, now) {
  if (run.phase !== "ask") return run;
  const prompt = pack.prompts.find((p) => p.id === run.ids[run.results.length]);
  const timeout = now >= run.deadline;
  const entry = timeout ? null : judge(prompt.answers, input, { exact: true });
  if (!timeout && !entry) return run;
  const result = {
    guess: timeout ? "" : input.trim(),
    name: entry?.name ?? "",
    score: entry?.score ?? 0,
    source: entry?.source ?? prompt.source,
    timeout,
  };
  return { ...run, results: [...run.results, result], phase: "reveal" };
}
export function next(run, now) {
  if (run.phase !== "reveal") return run;
  return {
    ...run,
    phase: run.results.length === 7 ? "done" : "ask",
    deadline: now + 25000,
  };
}
