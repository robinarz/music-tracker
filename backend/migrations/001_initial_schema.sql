CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  format TEXT NOT NULL CHECK(format IN ('vinyl', 'cd')),
  condition TEXT,
  current_price REAL,
  currency TEXT DEFAULT 'USD',
  url TEXT NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('discogs', 'rakuten')),
  external_id TEXT,
  images TEXT,
  label TEXT,
  catalog_number TEXT,
  release_date TEXT,
  status TEXT DEFAULT 'wishlist' CHECK(status IN ('wishlist', 'watching', 'purchased')),
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  price REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  checked_at TEXT DEFAULT CURRENT_TIMESTAMP,
  source TEXT NOT NULL CHECK(source IN ('discogs', 'rakuten')),
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS migrations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT DEFAULT CURRENT_TIMESTAMP
);
