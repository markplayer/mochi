/**
 * Fork-only data upgrades, independent of upstream's numbered schema migrations.
 * Namespaced sync_config markers travel with backups without changing upstream history.
 */
import type { SqliteDatabase } from './handle.ts';
import { withTx } from './tx.ts';
import type { TxDatabase } from './tx.ts';

type ForkDatabase = Pick<SqliteDatabase, 'prepare' | 'exec'> & TxDatabase;
export const MOCHI_BRANDING_KEY = 'mochi:migration:branding:v1';

/** Returns true only when the upgrade was applied by this call. */
export function applyMochiMigrations(database: ForkDatabase): boolean {
  const applied = () => database.prepare('SELECT value FROM sync_config WHERE key = ?').get(MOCHI_BRANDING_KEY) !== undefined;
  if (applied()) return false;
  return withTx(database, () => {
    // Another startup may have completed while this connection waited for the lock.
    if (applied()) return false;
    database.exec(`
      UPDATE sync_config SET value = 'Mochi' WHERE key = 'app_name' AND value = 'Yuvomi';
      UPDATE local_calendars SET name = 'Mochi' WHERE is_default = 1 AND name = 'Yuvomi';
    `);
    database.prepare('INSERT INTO sync_config (key, value) VALUES (?, ?)').run(MOCHI_BRANDING_KEY, '1');
    return true;
  }, { immediate: true });
}
