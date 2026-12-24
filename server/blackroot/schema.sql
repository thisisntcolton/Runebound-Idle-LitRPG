-- Dedicated server-owned database, not a browser-accessible schema.
BEGIN;
CREATE TABLE IF NOT EXISTS blackroot_online_foundation (
  id integer PRIMARY KEY CHECK (id = 1),
  payload jsonb NOT NULL
);
REVOKE ALL ON blackroot_online_foundation FROM PUBLIC;
COMMIT;
