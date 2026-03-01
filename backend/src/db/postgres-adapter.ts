import postgres from 'postgres';
import type { DatabaseClient } from './interface.ts';

export class PostgresAdapter implements DatabaseClient {
  private sql: ReturnType<typeof postgres>;
  private lastInsertId: number = 0;
  private lastChanges: number = 0;

  constructor(connectionString: string) {
    this.sql = postgres(connectionString);
  }

  query<T = unknown>(sql: string, params: unknown[] = []): T[] {
    throw new Error('Use async queryAsync instead for PostgreSQL');
  }

  queryOne<T = unknown>(sql: string, params: unknown[] = []): T | null {
    throw new Error('Use async queryOneAsync instead for PostgreSQL');
  }

  execute(sql: string, params: unknown[] = []): void {
    throw new Error('Use async executeAsync instead for PostgreSQL');
  }

  async queryAsync<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.sql.unsafe(sql, params);
    return result as T[];
  }

  async queryOneAsync<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
    const result = await this.sql.unsafe(sql, params);
    return result.length > 0 ? (result[0] as T) : null;
  }

  async executeAsync(sql: string, params: unknown[] = []): Promise<void> {
    const result = await this.sql.unsafe(sql, params);
    this.lastChanges = Array.isArray(result) ? result.length : 0;
  }

  transaction<T>(fn: () => T): T {
    throw new Error('Use async transactionAsync instead for PostgreSQL');
  }

  async transactionAsync<T>(fn: (sql: typeof this.sql) => Promise<T>): Promise<T> {
    return this.sql.begin(fn);
  }

  async close(): Promise<void> {
    await this.sql.end();
  }

  getLastInsertId(): number {
    return this.lastInsertId;
  }

  getChanges(): number {
    return this.lastChanges;
  }
}
