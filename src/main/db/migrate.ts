import type { AppDatabase } from './client';
import { MIGRATIONS } from './schema';

export interface MigrationResult {
  appliedVersions: number[];
  currentVersion: number;
}

export function runMigrations(database: AppDatabase): MigrationResult {
  database.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);',
  );

  const existingRows = database.query('SELECT version FROM schema_migrations ORDER BY version ASC');
  const appliedVersions = new Set(
    existingRows
      .map((row) => (typeof row.version === 'number' ? row.version : Number(row.version)))
      .filter((version) => Number.isInteger(version)),
  );

  const newlyApplied: number[] = [];
  for (const migration of MIGRATIONS) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }
    const appliedAt = new Date().toISOString();
    database.transaction(() => {
      database.exec(migration.sql);
      database.run('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [
        migration.version,
        appliedAt,
      ]);
    });
    newlyApplied.push(migration.version);
  }

  const versionRows = database.query('SELECT MAX(version) AS version FROM schema_migrations');
  const versionValue = versionRows[0]?.version;
  const currentVersion =
    typeof versionValue === 'number' && Number.isFinite(versionValue) ? versionValue : 0;

  return { appliedVersions: newlyApplied, currentVersion };
}
