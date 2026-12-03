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
export function deal(pack, seed) {
  const rng = seed ? seeded(seed) : Math.random;
  const ids = pack.prompts.map((p) => p.id);
  if (ids.length < 7) throw Error("A world needs at least seven prompts.");
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, 7);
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
export function judge(answers, input) {
  const guess = normalize(input);
  if (!guess) return null;
  const near = new Set();
  for (const a of answers)
    for (const label of [a.name, ...(a.aliases ?? [])]) {
      const key = normalize(label);
      if (key === guess) return a;
      if (oneSlip(guess, key)) near.add(a);
    }
  return near.size === 1 ? near.values().next().value : null;
}
export function createRun(pack, mode, day, version, now) {
  return {
    world: pack.id,
    mode,
    day,
    version,
    ids: deal(pack, mode === "daily" ? pack.id + "|" + day : null),
    results: [],
    phase: "ask",
    deadline: now + 25000,
  };
}
export function answer(run, pack, input, now) {
  if (run.phase !== "ask") return run;
  const prompt = pack.prompts.find((p) => p.id === run.ids[run.results.length]);
  const timeout = now >= run.deadline;
  const entry = timeout ? null : judge(prompt.answers, input);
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
