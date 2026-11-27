import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

process.env.DB_PATH = ':memory:';
process.env.SESSION_SECRET = 'mochi-branding-regression-secret';
const db = await import('../server/db.js');
const { applyMochiMigrations, MOCHI_BRANDING_KEY } = await import('../server/db/mochi-migrations.ts');

function legacyHousehold(appName, calendarName) {
  const conn = new DatabaseSync(':memory:');
  conn.exec('CREATE TABLE sync_config (key TEXT PRIMARY KEY, value TEXT); CREATE TABLE local_calendars (id INTEGER PRIMARY KEY, name TEXT, is_default INTEGER);');
  if (appName !== undefined) conn.prepare("INSERT INTO sync_config VALUES ('app_name', ?)").run(appName);
  conn.prepare('INSERT INTO local_calendars VALUES (1, ?, 1)').run(calendarName);
  conn.prepare("INSERT INTO local_calendars VALUES (2, 'Mochi', 0)").run();
  return conn;
}

test('upgrade rebrands only former default names and is idempotent', () => {
  const conn = legacyHousehold('Mochi', 'Mochi');
  try {
    assert.equal(applyMochiMigrations(conn), true);
    assert.equal(applyMochiMigrations(conn), false);
    assert.equal(conn.prepare("SELECT value FROM sync_config WHERE key = 'app_name'").get().value, 'Mochi');
    assert.equal(conn.prepare('SELECT name FROM local_calendars WHERE id = 1').get().name, 'Mochi');
    assert.equal(conn.prepare('SELECT name FROM local_calendars WHERE id = 2').get().name, 'Mochi');
  } finally { conn.close(); }
});

test('upgrade preserves custom names and absent app-name preference', () => {
  for (const appName of ['Our home', undefined]) {
    const conn = legacyHousehold(appName, 'Family diary');
    try {
      applyMochiMigrations(conn);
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


test('fork tracking does not consume or change upstream migration numbers', () => {
  const conn = legacyHousehold('Yuvomi', 'Yuvomi');
  try {
    conn.exec("CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, description TEXT); INSERT INTO schema_migrations VALUES (269, 'upstream schema change');");
    applyMochiMigrations(conn);
    assert.equal(conn.prepare('SELECT COUNT(*) AS n FROM schema_migrations').get().n, 1);
    assert.equal(conn.prepare('SELECT description FROM schema_migrations WHERE version = 269').get().description, 'upstream schema change');
    assert.equal(conn.prepare('SELECT value FROM sync_config WHERE key = ?').get(MOCHI_BRANDING_KEY).value, '1');
    // A deliberate name change after the one-time upgrade must not be undone next boot.
    conn.prepare("UPDATE sync_config SET value = 'Yuvomi' WHERE key = 'app_name'").run();
    assert.equal(applyMochiMigrations(conn), false);
    assert.equal(conn.prepare("SELECT value FROM sync_config WHERE key = 'app_name'").get().value, 'Yuvomi');
  } finally { conn.close(); }
});

test('a failed upgrade rolls back both names and never records completion', () => {
  const conn = legacyHousehold('Yuvomi', 'Yuvomi');
  try {
    conn.exec("CREATE TRIGGER reject_branding BEFORE UPDATE ON local_calendars BEGIN SELECT RAISE(ABORT, 'fixture failure'); END;");
    assert.throws(() => applyMochiMigrations(conn), /fixture failure/);
    assert.equal(conn.prepare("SELECT value FROM sync_config WHERE key = 'app_name'").get().value, 'Yuvomi');
    assert.equal(conn.prepare('SELECT value FROM sync_config WHERE key = ?').get(MOCHI_BRANDING_KEY), undefined);
    conn.exec('DROP TRIGGER reject_branding');
    assert.equal(applyMochiMigrations(conn), true);
  } finally { conn.close(); }
});

test('branding guard detects new labels without rejecting established storage names', async () => {
  const { brandingFindings, checkBranding } = await import('../scripts/check-mochi-branding.mjs');
  assert.equal(brandingFindings('public/new-page.js', "const title = 'Welcome to Yuvomi';").length, 1);
  assert.equal(brandingFindings('public/locales/en.json', '"folder": "Yuvomi/Documents"').length, 0);
  assert.equal(brandingFindings('server/services/google-drive-storage.js', "const APP_FOLDER_NAME = 'Yuvomi';").length, 0);
  assert.equal(brandingFindings('server/services/google-drive-storage.js', "const title = 'Yuvomi';").length, 1);
  assert.deepEqual(checkBranding(new URL('..', import.meta.url).pathname), []);
});
