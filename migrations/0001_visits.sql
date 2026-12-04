-- How visitors use the site (WEB-22). Written by the Worker only.
-- No cookies and nothing on the visitor's device: `visit` is a hash of
-- the day, the address and the browser with a secret salt, so one
-- visit's pages can be read together on that day and never joined
-- across days.

-- Pages seen, scroll depth, clicks, "See more", the agent opened.
CREATE TABLE events (
  id       INTEGER PRIMARY KEY,
  at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  visit    TEXT,
  type     TEXT NOT NULL,   -- view | scroll | click | more | agent
  path     TEXT,
  ref      TEXT,            -- the ?r= tag of the link they came from (view only)
  referrer TEXT,            -- the other site they came from, host only (view only)
  detail   TEXT             -- scroll: 25/50/75/100; click: where to; more: which entry
);
CREATE INDEX events_at ON events (at);
CREATE INDEX events_visit ON events (visit);

-- Every question to the agent, its answer, and the visitor's rating.
CREATE TABLE questions (
  id       TEXT PRIMARY KEY,  -- made by the browser for that answer, so a rating finds it
  at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  visit    TEXT,
  path     TEXT,
  heading  TEXT,
  question TEXT NOT NULL,
  answer   TEXT,
  outcome  TEXT NOT NULL DEFAULT 'answered',  -- answered | quota | rate | model
  rating   TEXT,              -- up | down
  reasons  TEXT,              -- JSON array of the chips chosen
  note     TEXT
);
CREATE INDEX questions_at ON questions (at);
