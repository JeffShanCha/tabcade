CREATE TABLE coin_tables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  layout TEXT NOT NULL UNIQUE,
  proof TEXT NOT NULL CHECK(length(proof) BETWEEN 17 AND 22),
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending', 'approved', 'rejected')),
  submitted TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed TEXT
);
CREATE INDEX coin_tables_review ON coin_tables(state, reviewed DESC, id DESC);
CREATE INDEX coin_tables_date ON coin_tables(submitted);
