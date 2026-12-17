export const normalize = (text) =>
  String(text)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("+", "plus")
    .replace(/[^\p{L}\p{N}]/gu, "");

const WORD_MAP = {
  pt: "part",
  ft: "feat",
  featuring: "feat",
  wit: "with",
  w: "with",
  luv: "love",
  u: "you",
  ya: "you",
  n: "and",
  mt: "mount",
  st: "saint",
  vs: "versus",
  v: "versus",
  hrs: "hours",
  hr: "hour",
  ii: "2",
  iii: "3",
  iv: "4",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  livin: "living",
  stumblin: "stumbling",
  blowin: "blowing",
  cruisin: "cruising",
  feelin: "feeling",
  runnin: "running",
  ballin: "balling",
  fallin: "falling",
  drivin: "driving",
  trippin: "tripping",
  sippin: "sipping",
  chillin: "chilling",
  nothin: "nothing",
  somethin: "something",
  fuckin: "fucking",
};

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "in",
  "on",
  "to",
  "for",
  "and",
  "or",
  "my",
  "his",
  "her",
  "your",
  "our",
  "it",
  "is",
  "at",
  "by",
  "from",
  "with",
  "feat",
  "s",
]);

const META_TAG_RE =
  /[\(\[]\s*(?:feat\.?|ft\.?|with\b|leak\b|og(?:\s+[^)\]]*)?|unreleased[^)\]]*|skit\b|intro\b|outro\b|interlude\b|remix\s+leak\b|original\b|snippet\b|tribute\b)[^)\]]*[\)\]]/gi;
const GENERIC_INNER_RE =
  /^(?:feat\.?|ft\.?|with\b|remix$|acoustic$|skit$|intro$|outro$|interlude$|leak$|og\b|extended$|deluxe$|edition$|version$|live$|radio\s+edit$|clean$|explicit$|\d{4}\s+film$|complete\s+edition$|eminem\s+tribute$|unreleased\b)/i;

function tokenize(text) {
  const cleaned = String(text ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\u2018\u2019\u2032`]/g, "'")
    .replaceAll("+", " plus ")
    .replaceAll("&", " and ")
    .replace(/([a-z]{2,})in'(?!\p{L})/gu, "$1ing")
    .replace(/'/g, "");
  return cleaned
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((tok) => WORD_MAP[tok] ?? tok);
}

function looseNormalize(text) {
  return tokenize(text).join("");
}

function meaningfulTokens(tokens) {
  const kept = tokens.filter((t) => !STOPWORDS.has(t));
  return kept.length ? kept : tokens;
}

function stripLeadingArticle(label) {
  const raw = String(label ?? "").trim();
  const m = /^(?:the|a|an)\s+(.+)$/i.exec(raw);
  return m && m[1].trim().length >= 3 ? m[1].trim() : "";
}

function extractForms(label) {
  const primary = String(label ?? "").trim();
  const metaStripped = primary
    .replace(META_TAG_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
  const outer = metaStripped
    .replace(/[\(\[][^)\]]*[\)\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const secondary = [];
  for (const base of [primary, metaStripped, outer]) {
    if (!base) continue;
    if (base !== primary && base !== metaStripped) secondary.push(base);
    const noArt = stripLeadingArticle(base);
    if (noArt) secondary.push(noArt);
  }
  for (const match of primary.matchAll(/[\(\[]([^)\]]{4,})[\)\]]/g)) {
    const inner = match[1].trim();
    if (!GENERIC_INNER_RE.test(inner)) secondary.push(inner);
  }
  return {
    primary,
    metaStripped: metaStripped && metaStripped !== primary ? metaStripped : "",
    secondary: [...new Set(secondary)],
  };
}

function buildLookup(answers) {
  const primaryStrict = new Map();
  const primaryLoose = new Map();
  const metaMap = new Map();
  const secondaryMap = new Map();

  const recordUnique = (map, key, answer) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, answer);
    else if (map.get(key) !== answer) map.set(key, null);
  };

  for (const answer of answers) {
    for (const label of [answer.name, ...(answer.aliases ?? [])]) {
      const sKey = normalize(label);
      const lKey = looseNormalize(label);
      if (sKey && !primaryStrict.has(sKey)) primaryStrict.set(sKey, answer);
      recordUnique(primaryLoose, lKey, answer);

      const forms = extractForms(label);
      if (forms.metaStripped) {
        recordUnique(metaMap, normalize(forms.metaStripped), answer);
        recordUnique(metaMap, looseNormalize(forms.metaStripped), answer);
      }
      for (const sec of forms.secondary) {
        recordUnique(secondaryMap, normalize(sec), answer);
        recordUnique(secondaryMap, looseNormalize(sec), answer);
      }
    }
  }
  return { primaryStrict, primaryLoose, metaMap, secondaryMap };
}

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
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4)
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
    Math.min(a.length, b.length) < 6 ||
    Math.abs(a.length - b.length) > limit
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

function editBudget(aLen, bLen) {
  const minLen = Math.min(aLen, bLen);
  const maxLen = Math.max(aLen, bLen);
  if (minLen < 4) return 0;
  if (minLen <= 5) return 1;
  if (minLen === 6) return maxLen >= 7 ? 2 : 1;
  if (minLen <= 11) return 2;
  if (minLen <= 17) return 3;
  return Math.min(5, Math.floor(minLen * 0.28));
}

function tokenMatchCost(gt, ct) {
  if (gt === ct) return 0;
  const minLen = Math.min(gt.length, ct.length);
  if (minLen >= 4 && (ct.startsWith(gt) || gt.startsWith(ct))) return 0.16;
  const limit = Math.max(gt.length, ct.length) >= 8 ? 2 : 1;
  if (minLen >= 4 && Math.abs(gt.length - ct.length) <= limit) {
    const dist = spellingDistance(gt, ct, limit);
    if (dist <= limit) return 0.22 * dist;
  }
  return Infinity;
}

function scoreLabelFuzzy(guessStrict, guessLoose, guessRawTokens, guessMeanTokens, label) {
  let bestScore = Infinity;
  const forms = extractForms(label);
  const variants = [
    forms.primary,
    forms.metaStripped,
    ...forms.secondary,
  ].filter(Boolean);

  for (const variant of variants) {
    for (const [g, k] of [
      [guessStrict, normalize(variant)],
      [guessLoose, looseNormalize(variant)],
    ]) {
      if (!g || !k) continue;
      if (g === k) return 0.001;
      const budget = editBudget(g.length, k.length);
      if (budget > 0 && Math.abs(g.length - k.length) <= budget) {
        const dist = spellingDistance(g, k, budget);
        if (dist <= budget) {
          const ratio = dist / Math.max(g.length, k.length);
          const cap = Math.min(g.length, k.length) <= 6 ? 0.34 : 0.4;
          if (ratio <= cap) {
            bestScore = Math.min(bestScore, ratio);
          }
        }
      }
    }

    const candTokens = tokenize(variant);
    const candMean = meaningfulTokens(candTokens);
    const gMean = guessMeanTokens;
    const gCharTotal = gMean.reduce((s, t) => s + t.length, 0);
    if (!gMean.length || !candMean.length || gCharTotal < 4) continue;

    if (gMean.length === 1) {
      if (gMean[0].length < 5 || candMean.length > 2) continue;
      let singleBest = Infinity;
      for (const ct of candMean) {
        singleBest = Math.min(singleBest, tokenMatchCost(gMean[0], ct));
      }
      if (singleBest <= 0.22) {
        const penalty = 0.26 + singleBest * 0.2 + (candMean.length - 1) * 0.04;
        bestScore = Math.min(bestScore, penalty);
      }
      continue;
    }

    const used = new Set();
    let matched = 0;
    let totalCost = 0;
    for (const gt of gMean) {
      let pick = -1;
      let pickCost = Infinity;
      for (let i = 0; i < candMean.length; i++) {
        if (used.has(i)) continue;
        const c = tokenMatchCost(gt, candMean[i]);
        if (c < pickCost) {
          pickCost = c;
          pick = i;
        }
      }
      if (pick >= 0 && pickCost < Infinity) {
        used.add(pick);
        matched++;
        totalCost += pickCost;
      }
    }

    const unmatchedGuess = gMean.length - matched;
    const guessCoverage = matched / gMean.length;
    const candCoverage = matched / candMean.length;
    if (
      matched >= 2 &&
      unmatchedGuess <= 1 &&
      guessCoverage >= 0.66 &&
      (candCoverage >= 0.35 || matched >= 3)
    ) {
      const avgTokenCost = totalCost / matched;
      const missingFrac = 1 - Math.min(1, candCoverage);
      const tokenScore =
        0.08 + avgTokenCost * 0.35 + unmatchedGuess * 0.14 + missingFrac * 0.22;
      if (tokenScore < 0.45) {
        bestScore = Math.min(bestScore, tokenScore);
      }
    }
  }
  return bestScore;
}

function rankCandidates(answers, input) {
  const guessStrict = normalize(input);
  const guessLoose = looseNormalize(input);
  if (!guessStrict || guessStrict.length > 120) return [];
  const rawTokens = tokenize(input);
  const meanTokens = meaningfulTokens(rawTokens);

  const scored = [];
  for (const answer of answers) {
    let best = Infinity;
    for (const label of [answer.name, ...(answer.aliases ?? [])]) {
      best = Math.min(
        best,
        scoreLabelFuzzy(guessStrict, guessLoose, rawTokens, meanTokens, label),
      );
    }
    if (best < Infinity) scored.push({ answer, score: best });
  }
  scored.sort(
    (a, b) => a.score - b.score || b.answer.score - a.answer.score,
  );
  return scored;
}

export function suggest(answers, input, limit = 3) {
  const guessStrict = normalize(input);
  if (!guessStrict || guessStrict.length < 5) return [];
  return rankCandidates(answers, input)
    .slice(0, limit)
    .map((entry) => entry.answer);
}

export function judge(answers, input, { exact = false } = {}) {
  const guessStrict = normalize(input);
  if (!guessStrict) return null;
  const guessLoose = looseNormalize(input);
  const { primaryStrict, primaryLoose, metaMap, secondaryMap } =
    buildLookup(answers);

  if (primaryStrict.has(guessStrict)) return primaryStrict.get(guessStrict);
  if (guessLoose && primaryLoose.get(guessLoose))
    return primaryLoose.get(guessLoose);
  if (metaMap.get(guessStrict)) return metaMap.get(guessStrict);
  if (guessLoose && metaMap.get(guessLoose)) return metaMap.get(guessLoose);
  if (secondaryMap.get(guessStrict)) return secondaryMap.get(guessStrict);
  if (guessLoose && secondaryMap.get(guessLoose))
    return secondaryMap.get(guessLoose);

  if (exact) return null;

  const ranked = rankCandidates(answers, input);
  if (!ranked.length) return null;
  if (
    ranked.length > 1 &&
    Math.abs(ranked[0].score - ranked[1].score) <= 0.03
  ) {
    return null;
  }
  return ranked[0].answer;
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