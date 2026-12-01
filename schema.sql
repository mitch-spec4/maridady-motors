CREATE TABLE IF NOT EXISTS makes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE, logo TEXT, popular INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS models (id INTEGER PRIMARY KEY, make_id INTEGER REFERENCES makes(id), name TEXT NOT NULL);
-- Filter lists (years, price_range, colors, mileage, engine, fuel_type, drive_type, condition_type, body_type) as JSON
CREATE TABLE IF NOT EXISTS lookups (kind TEXT PRIMARY KEY, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cars (
  id INTEGER PRIMARY KEY, stock_id TEXT, title TEXT, make_id INTEGER, model_id INTEGER, year INTEGER,
  price INTEGER, mileage INTEGER, engine INTEGER, transmission TEXT, color_id TEXT, fuel_id TEXT, drive_id TEXT,
  body_id TEXT, condition TEXT, category TEXT DEFAULT '5', status TEXT DEFAULT 'available', featured INTEGER DEFAULT 0,
  description TEXT, photos TEXT DEFAULT '[]', seller_name TEXT, seller_phone TEXT, user_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS cars_search ON cars (status, category, make_id, price);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE NOT NULL, phone TEXT, password TEXT NOT NULL, role TEXT DEFAULT 'buyer', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, title TEXT, image TEXT, body TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS pages (slug TEXT PRIMARY KEY, title TEXT, body TEXT);
-- Every form submission (import quote, finance, carrier, referral, complaints, enquiries, reviews...)
CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, type TEXT, data TEXT, status TEXT DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reset_tokens (token_hash TEXT PRIMARY KEY, user_id INTEGER, expires INTEGER);
