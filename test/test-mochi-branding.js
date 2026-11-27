import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

process.env.DB_PATH = ':memory:';
process.env.SESSION_SECRET = 'mochi-branding-regression-secret';
const db = await import('../server/db.js');
const migration = db.MIGRATIONS.find((item) => item.description.startsWith('Mochi branding'));

function legacyHousehold(appName, calendarName) {
  const conn = new DatabaseSync(':memory:');
  conn.exec('CREATE TABLE sync_config (key TEXT PRIMARY KEY, value TEXT); CREATE TABLE local_calendars (id INTEGER PRIMARY KEY, name TEXT, is_default INTEGER);');
  if (appName !== undefined) conn.prepare("INSERT INTO sync_config VALUES ('app_name', ?)").run(appName);
  conn.prepare('INSERT INTO local_calendars VALUES (1, ?, 1)').run(calendarName);
  conn.prepare("INSERT INTO local_calendars VALUES (2, 'Yuvomi', 0)").run();
  return conn;
}

test('upgrade rebrands only former default names and is idempotent', () => {
  const conn = legacyHousehold('Yuvomi', 'Yuvomi');
  try {
    conn.exec(migration.up);
    conn.exec(migration.up);
    assert.equal(conn.prepare("SELECT value FROM sync_config WHERE key = 'app_name'").get().value, 'Mochi');
    assert.equal(conn.prepare('SELECT name FROM local_calendars WHERE id = 1').get().name, 'Mochi');
    assert.equal(conn.prepare('SELECT name FROM local_calendars WHERE id = 2').get().name, 'Yuvomi');
  } finally { conn.close(); }
});

test('upgrade preserves custom names and absent app-name preference', () => {
  for (const appName of ['Our home', undefined]) {
    const conn = legacyHousehold(appName, 'Family diary');
    try {
      conn.exec(migration.up);
      assert.equal(conn.prepare("SELECT value FROM sync_config WHERE key = 'app_name'").get()?.value, appName);
      assert.equal(conn.prepare('SELECT name FROM local_calendars WHERE id = 1').get().name, 'Family diary');
    } finally { conn.close(); }
  }
});

test('fresh database and installable app use Mochi', () => {
  assert.equal(db.get().prepare('SELECT name FROM local_calendars WHERE is_default = 1').get().name, 'Mochi');
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.short_name, 'Mochi');
  assert.match(manifest.name, /^Mochi\b/);
});
