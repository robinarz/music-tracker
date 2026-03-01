export interface DatabaseClient {
  query<T = unknown>(sql: string, params?: unknown[]): T[];
  queryOne<T = unknown>(sql: string, params?: unknown[]): T | null;
  execute(sql: string, params?: unknown[]): void;
  transaction<T>(fn: () => T): T;
  close(): void;
}

export interface QueryResult {
  changes: number;
  lastInsertRowid?: number;
}
