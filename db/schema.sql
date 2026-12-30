BEGIN;
CREATE SCHEMA IF NOT EXISTS oneseat;
CREATE TABLE IF NOT EXISTS oneseat.rooms (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK(kind IN ('poster','workshop')),
  expires_at timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '24 hours')
);
CREATE TABLE IF NOT EXISTS oneseat.passes (
  room uuid REFERENCES oneseat.rooms ON DELETE CASCADE,
  id text, constraints jsonb NOT NULL, version int NOT NULL DEFAULT 1,
  PRIMARY KEY (room,id)
);
CREATE TABLE IF NOT EXISTS oneseat.slots (
  room uuid REFERENCES oneseat.rooms ON DELETE CASCADE,
  id text, provider text NOT NULL, terms jsonb NOT NULL, version int NOT NULL DEFAULT 1,
  withdrawn boolean NOT NULL DEFAULT false,
  PRIMARY KEY (room,id)
);
CREATE TABLE IF NOT EXISTS oneseat.operations (
  room uuid REFERENCES oneseat.rooms ON DELETE CASCADE,
  id uuid, kind text NOT NULL CHECK(kind IN ('hold','release')),
  pass text NOT NULL, slot text NOT NULL, terms jsonb NOT NULL,
  deadline timestamptz NOT NULL, result jsonb,
  PRIMARY KEY(room,id), FOREIGN KEY (room,pass) REFERENCES oneseat.passes(room,id),
  FOREIGN KEY (room,slot) REFERENCES oneseat.slots(room,id)
);
CREATE TABLE IF NOT EXISTS oneseat.holds (
  room uuid REFERENCES oneseat.rooms ON DELETE CASCADE, id uuid,
  pass text NOT NULL, slot text NOT NULL,
  state text NOT NULL CHECK (state IN ('active','expired','released')),
  created_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
  PRIMARY KEY(room,id), FOREIGN KEY (room,id) REFERENCES oneseat.operations(room,id),
  FOREIGN KEY (room,pass) REFERENCES oneseat.passes(room,id),
  FOREIGN KEY (room,slot) REFERENCES oneseat.slots(room,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_per_pass ON oneseat.holds(room,pass) WHERE state='active';
CREATE UNIQUE INDEX IF NOT EXISTS one_per_unit ON oneseat.holds(room,slot) WHERE state='active';
CREATE TABLE IF NOT EXISTS oneseat.events (
  room uuid REFERENCES oneseat.rooms ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz DEFAULT clock_timestamp(),
  reason text NOT NULL, pass text, slot text, operation uuid
);
CREATE INDEX IF NOT EXISTS room_log ON oneseat.events(room,seq);
CREATE INDEX IF NOT EXISTS room_expiry ON oneseat.rooms(expires_at);
COMMIT;

