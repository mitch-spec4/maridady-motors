// One database API for local dev (SQLite file) and production (Turso / libSQL over the network).
// Production: set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN (secret) in the host's environment settings.
const fs = require('fs');
const path = require('path');
const { createClient } = require('@libsql/client');

const SEED_DB = path.join(__dirname, '../data/maridady.db');
let url = process.env.TURSO_DATABASE_URL;
if (!url) {
  // No hosted DB: use the file built at deploy time (copied to /tmp on Vercel, where it is temporary)
  let file = SEED_DB;
  if (process.env.VERCEL && !process.env.SEEDING) { // the build writes data/, the running site copies it to /tmp
    file = '/tmp/maridady.db';
    if (!fs.existsSync(file) && fs.existsSync(SEED_DB)) fs.copyFileSync(SEED_DB, file);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  url = 'file:' + file;
}
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

const clean = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === undefined ? null : v]));
const exec = (sql, p = {}) => client.execute({ sql, args: clean(p) });
const all = async (sql, p) => (await exec(sql, p)).rows.map(r => ({ ...r }));
const one = async (sql, p) => (await all(sql, p))[0];
const run = async (sql, p) => { const r = await exec(sql, p); return { lastInsertRowid: Number(r.lastInsertRowid), changes: r.rowsAffected }; };
const ready = client.executeMultiple(fs.readFileSync(path.join(__dirname, '../schema.sql'), 'utf8'));

// Filter lists change rarely: cache them for a minute so templates can read them synchronously
let cache = {}, loadedAt = 0;
async function loadLookups() {
  if (Date.now() - loadedAt < 60e3) return;
  cache = Object.fromEntries((await all('SELECT kind, json FROM lookups')).map(r => [r.kind, JSON.parse(r.json)]));
  loadedAt = Date.now();
}
const lookup = kind => cache[kind] || [];
const label = (kind, id) => lookup(kind).find(x => String(x.id ?? x.name) === String(id))?.name ?? '';

module.exports = { client, all, one, run, ready, loadLookups, lookup, label, refreshLookups: () => (loadedAt = 0) };
