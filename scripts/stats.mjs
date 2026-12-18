import { execFileSync } from "node:child_process";
import { worlds } from "../public/js/worlds.js";

function parseArgs(argv) {
  let days = 30;
  let all = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--all") {
      all = true;
    } else if (arg === "--days" && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1) {
        throw new Error("--days requires a positive integer");
      }
      days = n;
    } else if (arg.startsWith("--days=")) {
      const n = Number(arg.slice(7));
      if (!Number.isInteger(n) || n < 1) {
        throw new Error("--days requires a positive integer");
      }
      days = n;
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: npm run stats [-- --days <N> | --all]");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { days, all };
}

function queryRemote(sql) {
  let stdout;
  try {
    stdout = execFileSync(
      "wrangler",
      ["d1", "execute", "krillport-stats", "--remote", "--json", "--command", sql],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
      },
    );
  } catch (err) {
    if (err.code === "ENOENT") {
      console.error(
        'Could not find "wrangler" on PATH. On NixOS, run:\n  HOME=/home/sou nix-shell -p nodejs_22 wrangler --run "npm run stats"',
      );
      process.exit(1);
    }
    const detail = err.stderr?.toString()?.trim() || err.message;
    console.error("Failed to query krillport-stats:", detail);
    process.exit(1);
  }

  const parsed = JSON.parse(stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  return first?.results ?? [];
}

function formatRate(completed, started) {
  if (!started) return "—";
  return `${((completed / started) * 100).toFixed(1)}%`;
}

function printTable(headers, rows) {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => String(r[i]).length)),
  );
  const line = (cells) =>
    cells.map((c, i) => String(c).padEnd(widths[i])).join("  ");
  console.log(line(headers));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const row of rows) console.log(line(row));
}

function main() {
  const { days, all } = parseArgs(process.argv.slice(2));
  const where = all ? "" : `WHERE day >= date('now', '-${days} days') `;
  const sql = `SELECT day, world, mode, unique_visitors, games_started, games_completed FROM daily_totals ${where}ORDER BY day DESC, world ASC, mode ASC`;
  const rows = queryRemote(sql);

  let siteVisitors = 0;
  let playedVisitors = 0;
  let totalStarted = 0;
  let totalCompleted = 0;

  const byWorld = Object.fromEntries(
    Object.keys(worlds).map((id) => [
      id,
      {
        unique: 0,
        dailyStarted: 0,
        dailyCompleted: 0,
        unlimitedStarted: 0,
        unlimitedCompleted: 0,
      },
    ]),
  );
  const byDay = new Map();

  for (const row of rows) {
    let dayEntry = byDay.get(row.day);
    if (!dayEntry) {
      dayEntry = {
        unique: 0,
        played: 0,
        started: 0,
        completed: 0,
      };
      byDay.set(row.day, dayEntry);
    }

    if (row.world === "" && row.mode === "") {
      siteVisitors += row.unique_visitors;
      dayEntry.unique += row.unique_visitors;
    } else if (row.world === "_any" && row.mode === "") {
      playedVisitors += row.unique_visitors;
      totalStarted += row.games_started;
      totalCompleted += row.games_completed;
      dayEntry.played += row.unique_visitors;
      dayEntry.started += row.games_started;
      dayEntry.completed += row.games_completed;
    } else if (Object.hasOwn(byWorld, row.world)) {
      const w = byWorld[row.world];
      if (row.mode === "") {
        w.unique += row.unique_visitors;
      } else if (row.mode === "daily") {
        w.dailyStarted += row.games_started;
        w.dailyCompleted += row.games_completed;
      } else if (row.mode === "unlimited") {
        w.unlimitedStarted += row.games_started;
        w.unlimitedCompleted += row.games_completed;
      }
    }
  }

  const noThemeVisitors = Math.max(0, siteVisitors - playedVisitors);
  const periodLabel = all ? "All recorded days" : `Last ${days} UTC days`;

  console.log(`Krillport Analytics (${periodLabel})`);
  console.log("=".repeat(42));
  console.log(`Daily unique visitors (sum):  ${siteVisitors}`);
  console.log(`Played at least one theme:    ${playedVisitors}`);
  console.log(`Visited without playing:      ${noThemeVisitors}`);
  console.log(`Games started:                ${totalStarted}`);
  console.log(`Games completed:              ${totalCompleted}`);
  console.log(
    `Completion rate:              ${formatRate(totalCompleted, totalStarted)}`,
  );

  console.log("\nBy theme");
  console.log("-".repeat(42));
  printTable(
    ["Theme", "Daily unique", "Daily S/C", "Unlimited S/C", "Total S/C", "Rate"],
    Object.entries(worlds).map(([id, w]) => {
      const stats = byWorld[id];
      const started = stats.dailyStarted + stats.unlimitedStarted;
      const completed = stats.dailyCompleted + stats.unlimitedCompleted;
      return [
        w.name,
        stats.unique,
        `${stats.dailyStarted}/${stats.dailyCompleted}`,
        `${stats.unlimitedStarted}/${stats.unlimitedCompleted}`,
        `${started}/${completed}`,
        formatRate(completed, started),
      ];
    }),
  );

  console.log("\nDaily breakdown");
  console.log("-".repeat(42));
  if (byDay.size === 0) {
    console.log("No events recorded for this period yet.");
  } else {
    printTable(
      ["UTC Date", "Unique", "Played", "No theme", "Started", "Completed"],
      [...byDay.entries()].map(([day, d]) => [
        day,
        d.unique,
        d.played,
        Math.max(0, d.unique - d.played),
        d.started,
        d.completed,
      ]),
    );
  }
}

main();
