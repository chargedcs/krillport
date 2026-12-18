CREATE TABLE IF NOT EXISTS daily_totals (
  day TEXT NOT NULL,
  world TEXT NOT NULL,
  mode TEXT NOT NULL,
  unique_visitors INTEGER NOT NULL DEFAULT 0,
  games_started INTEGER NOT NULL DEFAULT 0,
  games_completed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, world, mode)
);

CREATE TABLE IF NOT EXISTS daily_salt (
  day TEXT PRIMARY KEY,
  salt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_seen (
  day TEXT NOT NULL,
  scope TEXT NOT NULL,
  token TEXT NOT NULL,
  PRIMARY KEY (day, scope, token)
);
