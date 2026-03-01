CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  format TEXT NOT NULL CHECK(format IN ('vinyl', 'cd')),
  condition TEXT,
  current_price DECIMAL(10, 2),
  currency TEXT DEFAULT 'USD',
  country TEXT,
  url TEXT NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('discogs', 'rakuten')),
  external_id TEXT,
  images JSONB,
  label TEXT,
  catalog_number TEXT,
  release_date TEXT,
  status TEXT DEFAULT 'wishlist' CHECK(status IN ('wishlist', 'watching', 'purchased')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS price_history (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  price DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  checked_at TIMESTAMP DEFAULT NOW(),
  source TEXT NOT NULL CHECK(source IN ('discogs', 'rakuten'))
);

CREATE TABLE IF NOT EXISTS migrations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_items_artist ON items(artist);
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
CREATE INDEX IF NOT EXISTS idx_items_format ON items(format);
CREATE INDEX IF NOT EXISTS idx_items_source ON items(source);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON items(created_at);
CREATE INDEX IF NOT EXISTS idx_price_history_item_id ON price_history(item_id);
CREATE INDEX IF NOT EXISTS idx_price_history_checked_at ON price_history(checked_at);
