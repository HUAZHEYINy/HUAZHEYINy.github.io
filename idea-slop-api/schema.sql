-- idea_slop: likes and comments. Apply with:
--   npx wrangler d1 execute idea-slop --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS votes (
  game  TEXT    NOT NULL,
  voter TEXT    NOT NULL,          -- random id kept in the visitor's browser
  value INTEGER NOT NULL,          -- 1 = thumbs up, -1 = thumbs down
  iph   TEXT    NOT NULL,          -- salted hash of the IP, never the IP itself
  ts    INTEGER NOT NULL,
  PRIMARY KEY (game, voter)
);
CREATE TABLE IF NOT EXISTS comments (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT    NOT NULL,
  name TEXT    NOT NULL DEFAULT '',
  text TEXT    NOT NULL,
  iph  TEXT    NOT NULL,
  ts   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_game ON comments (game, id DESC);
CREATE TABLE IF NOT EXISTS rate (
  k   TEXT PRIMARY KEY,
  n   INTEGER NOT NULL,
  exp INTEGER NOT NULL
);
