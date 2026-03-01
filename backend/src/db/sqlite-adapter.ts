import { Database } from 'bun:sqlite';
import type { DatabaseClient, QueryResult } from './interface.ts';

export class SqliteAdapter implements DatabaseClient {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path, { create: true });
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
  }

  query<T = unknown>(sql: string, params: unknown[] = []): T[] {
    return this.db.query<T, unknown[]>(sql).all(...params);
  }

  queryOne<T = unknown>(sql: string, params: unknown[] = []): T | null {
    return this.db.query<T, unknown[]>(sql).get(...params) || null;
  }

  execute(sql: string, params: unknown[] = []): void {
    if (params.length > 0) {
      this.db.prepare(sql).run(...params);
    } else {
      this.db.exec(sql);
    }
  }

  transaction<T>(fn: () => T): T {
    return this.db.transaction(fn)();
  }

  close(): void {
    this.db.close();
  }

  getLastInsertId(): number {
    const result = this.queryOne<{ id: number }>('SELECT last_insert_rowid() as id');
    return result?.id || 0;
  }

  getChanges(): number {
    const result = this.queryOne<{ changes: number }>('SELECT changes() as changes');
    return result?.changes || 0;
  }

  get native(): Database {
    return this.db;
  }
}
