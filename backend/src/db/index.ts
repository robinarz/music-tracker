import { Database } from 'bun:sqlite';
import postgres from 'postgres';
import { config } from '../config.ts';
import { logger } from '../utils/logger.ts';

type DbConnection = Database | ReturnType<typeof postgres>;

let db: DbConnection | null = null;

export function getDatabase(): DbConnection {
  if (!db) {
    if (config.database.type === 'postgres') {
      if (!config.database.postgresUrl) {
        throw new Error('PostgreSQL URL not configured');
      }
      db = postgres(config.database.postgresUrl);
      logger.info('PostgreSQL connection established', { 
        url: config.database.postgresUrl.replace(/:[^:@]+@/, ':****@') 
      });
    } else {
      db = new Database(config.databasePath, { create: true });
      (db as Database).exec('PRAGMA foreign_keys = ON;');
      (db as Database).exec('PRAGMA journal_mode = WAL;');
      logger.info('SQLite database connection established', { path: config.databasePath });
    }
  }
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    if (config.database.type === 'postgres') {
      await (db as ReturnType<typeof postgres>).end();
    } else {
      (db as Database).close();
    }
    db = null;
    logger.info('Database connection closed');
  }
}

export function isDatabasePostgres(db: DbConnection): db is ReturnType<typeof postgres> {
  return config.database.type === 'postgres';
}

export function isDatabaseSqlite(db: DbConnection): db is Database {
  return config.database.type === 'sqlite';
}
