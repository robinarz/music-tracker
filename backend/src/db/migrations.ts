import { Database } from 'bun:sqlite';
import { getDatabase } from './index.ts';
import { logger } from '../utils/logger.ts';
import { readdirSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface Migration {
  id: number;
  name: string;
}

function getAppliedMigrations(db: Database): Set<string> {
  const result = db.query<Migration, []>('SELECT name FROM migrations').all();
  return new Set(result.map((row) => row.name));
}

function getMigrationFiles(): Array<{ id: number; name: string; path: string }> {
  const migrationsDir = join(__dirname, '../../migrations');
  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  return files.map((file, index) => ({
    id: index + 1,
    name: file,
    path: join(migrationsDir, file),
  }));
}

export function runMigrations(): void {
  const db = getDatabase();

  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const applied = getAppliedMigrations(db);
  const migrations = getMigrationFiles();

  for (const migration of migrations) {
    if (applied.has(migration.name)) {
      logger.debug(`Migration already applied: ${migration.name}`);
      continue;
    }

    logger.info(`Running migration: ${migration.name}`);
    
    const sql = readFileSync(migration.path, 'utf-8');
    
    try {
      db.transaction(() => {
        db.exec(sql);
        db.prepare('INSERT INTO migrations (id, name) VALUES (?, ?)').run(
          migration.id,
          migration.name
        );
      })();
      
      logger.info(`Migration completed: ${migration.name}`);
    } catch (error) {
      logger.error(`Migration failed: ${migration.name}`, error);
      throw error;
    }
  }

  logger.info('All migrations completed successfully');
}

if (import.meta.main) {
  runMigrations();
}
