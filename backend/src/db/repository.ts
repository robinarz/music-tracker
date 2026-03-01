import { Database } from 'bun:sqlite';
import postgres from 'postgres';
import type {
  Item,
  PriceHistory,
  CreateItemInput,
  UpdateItemInput,
  ItemFilters,
  ItemSort,
} from '../types/index.ts';

// Database adapter interface
interface DatabaseAdapter {
  query<T>(sql: string, params: unknown[]): Promise<T[]> | T[];
  queryOne<T>(sql: string, params: unknown[]): Promise<T | null> | T | null;
  execute(sql: string, params: unknown[]): Promise<{ changes: number; lastInsertId?: number }> | { changes: number; lastInsertId?: number };
  getLastInsertId(): Promise<number> | number;
  transformPlaceholders(sql: string): string;
}

// SQLite adapter
class SQLiteAdapter implements DatabaseAdapter {
  constructor(private db: Database) {}

  query<T>(sql: string, params: unknown[]): T[] {
    return this.db.query<T, unknown[]>(sql).all(...params);
  }

  queryOne<T>(sql: string, params: unknown[]): T | null {
    return this.db.query<T, unknown[]>(sql).get(...params) || null;
  }

  execute(sql: string, params: unknown[]): { changes: number; lastInsertId?: number } {
    const result = this.db.prepare(sql).run(...params);
    return {
      changes: result.changes,
      lastInsertId: result.lastInsertRowID as number,
    };
  }

  getLastInsertId(): number {
    return this.db.query<{ id: number }, []>('SELECT last_insert_rowid() as id').get()!.id;
  }

  transformPlaceholders(sql: string): string {
    // SQLite uses ? placeholders, no transformation needed
    return sql;
  }
}

// PostgreSQL adapter
class PostgreSQLAdapter implements DatabaseAdapter {
  constructor(private sql: postgres.Sql) {}

  async query<T>(sql: string, params: unknown[]): Promise<T[]> {
    const transformedSql = this.transformPlaceholders(sql);
    const result = await this.sql.unsafe<T>(transformedSql, params as any[]);
    return result as T[];
  }

  async queryOne<T>(sql: string, params: unknown[]): Promise<T | null> {
    const transformedSql = this.transformPlaceholders(sql);
    const result = await this.sql.unsafe<T>(transformedSql, params as any[]);
    return result.length > 0 ? result[0] : null;
  }

  async execute(sql: string, params: unknown[]): Promise<{ changes: number; lastInsertId?: number }> {
    const transformedSql = this.transformPlaceholders(sql);
    const result = await this.sql.unsafe(transformedSql, params as any[]);
    return {
      changes: result.count ?? 0,
    };
  }

  async getLastInsertId(): Promise<number> {
    // For PostgreSQL, we use RETURNING id in INSERT statements
    throw new Error('PostgreSQL uses RETURNING id in INSERT statements');
  }

  transformPlaceholders(sql: string): string {
    // Transform ? to $1, $2, $3, etc. for PostgreSQL
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  }
}

// Type guard to check if result is a Promise
function isPromise<T>(value: T | Promise<T>): value is Promise<T> {
  return value instanceof Promise;
}

export class ItemRepository {
  private adapter: DatabaseAdapter;
  private dbType: 'sqlite' | 'postgres';

  constructor(db: Database | postgres.Sql) {
    if ('query' in db && 'prepare' in db) {
      // SQLite (bun:sqlite)
      this.adapter = new SQLiteAdapter(db as Database);
      this.dbType = 'sqlite';
    } else {
      // PostgreSQL
      this.adapter = new PostgreSQLAdapter(db as postgres.Sql);
      this.dbType = 'postgres';
    }
  }

  async findAll(filters?: ItemFilters, sort?: ItemSort): Promise<Item[]> {
    let query = 'SELECT * FROM items WHERE 1=1';
    const params: unknown[] = [];

    if (filters?.format) {
      query += ' AND format = ?';
      params.push(filters.format);
    }

    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters?.source) {
      query += ' AND source = ?';
      params.push(filters.source);
    }

    if (filters?.min_price !== undefined) {
      query += ' AND current_price >= ?';
      params.push(filters.min_price);
    }

    if (filters?.max_price !== undefined) {
      query += ' AND current_price <= ?';
      params.push(filters.max_price);
    }

    if (filters?.search) {
      query += ' AND (title LIKE ? OR artist LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (sort) {
      const column = sort.field === 'price' ? 'current_price' : sort.field;
      query += ` ORDER BY ${column} ${sort.order.toUpperCase()}`;
    } else {
      query += ' ORDER BY created_at DESC';
    }

    const result = this.adapter.query<Item>(query, params);
    return isPromise(result) ? await result : result;
  }

  async findById(id: number): Promise<Item | null> {
    const result = this.adapter.queryOne<Item>('SELECT * FROM items WHERE id = ?', [id]);
    return isPromise(result) ? await result : result;
  }

  async create(input: CreateItemInput): Promise<Item> {
    const images = input.images ? JSON.stringify(input.images) : null;
    
    let insertQuery: string;
    const params: unknown[] = [
      input.title,
      input.artist,
      input.format,
      input.condition || null,
      input.current_price || null,
      input.currency || 'EUR',
      input.country || null,
      input.url,
      input.source,
      input.external_id || null,
      images,
      input.label || null,
      input.catalog_number || null,
      input.release_date || null,
      input.status || 'wishlist',
      input.notes || null,
    ];

    if (this.dbType === 'postgres') {
      // PostgreSQL uses RETURNING id
      insertQuery = `
        INSERT INTO items (
          title, artist, format, condition, current_price, currency, country, url,
          source, external_id, images, label, catalog_number, release_date,
          status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id
      `;
      
      const result = this.adapter.query<{ id: number }>(insertQuery, params);
      const rows = isPromise(result) ? await result : result;
      const id = rows[0].id;
      
      if (input.current_price) {
        await this.addPriceHistory(id, input.current_price, input.source, input.currency || 'USD');
      }

      return (await this.findById(id))!;
    } else {
      // SQLite uses last_insert_rowid()
      insertQuery = `
        INSERT INTO items (
          title, artist, format, condition, current_price, currency, country, url,
          source, external_id, images, label, catalog_number, release_date,
          status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const execResult = this.adapter.execute(insertQuery, params);
      const { lastInsertId } = isPromise(execResult) ? await execResult : execResult;
      const id = lastInsertId!;
      
      if (input.current_price) {
        await this.addPriceHistory(id, input.current_price, input.source, input.currency || 'USD');
      }

      return (await this.findById(id))!;
    }
  }

  async update(id: number, input: UpdateItemInput): Promise<Item | null> {
    const item = await this.findById(id);
    if (!item) return null;

    const updates: string[] = [];
    const params: unknown[] = [];

    if (input.title !== undefined) {
      updates.push('title = ?');
      params.push(input.title);
    }

    if (input.artist !== undefined) {
      updates.push('artist = ?');
      params.push(input.artist);
    }

    if (input.format !== undefined) {
      updates.push('format = ?');
      params.push(input.format);
    }

    if (input.condition !== undefined) {
      updates.push('condition = ?');
      params.push(input.condition);
    }

    if (input.current_price !== undefined) {
      updates.push('current_price = ?');
      params.push(input.current_price);
      
      if (input.current_price !== item.current_price) {
        await this.addPriceHistory(id, input.current_price, item.source, input.currency || item.currency);
      }
    }

    if (input.currency !== undefined) {
      updates.push('currency = ?');
      params.push(input.currency);
    }

    if (input.country !== undefined) {
      updates.push('country = ?');
      params.push(input.country);
    }

    if (input.url !== undefined) {
      updates.push('url = ?');
      params.push(input.url);
    }

    if (input.images !== undefined) {
      updates.push('images = ?');
      params.push(JSON.stringify(input.images));
    }

    if (input.label !== undefined) {
      updates.push('label = ?');
      params.push(input.label);
    }

    if (input.catalog_number !== undefined) {
      updates.push('catalog_number = ?');
      params.push(input.catalog_number);
    }

    if (input.release_date !== undefined) {
      updates.push('release_date = ?');
      params.push(input.release_date);
    }

    if (input.status !== undefined) {
      updates.push('status = ?');
      params.push(input.status);
    }

    if (input.notes !== undefined) {
      updates.push('notes = ?');
      params.push(input.notes);
    }

    if (updates.length === 0) {
      return item;
    }

    // Handle timestamp function difference
    const timestampFunc = this.dbType === 'postgres' ? 'NOW()' : 'CURRENT_TIMESTAMP';
    updates.push(`updated_at = ${timestampFunc}`);
    params.push(id);

    const query = `UPDATE items SET ${updates.join(', ')} WHERE id = ?`;
    const result = this.adapter.execute(query, params);
    if (isPromise(result)) await result;

    return await this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const result = this.adapter.execute('DELETE FROM items WHERE id = ?', [id]);
    const { changes } = isPromise(result) ? await result : result;
    return changes > 0;
  }

  async addPriceHistory(itemId: number, price: number, source: string, currency: string): Promise<void> {
    const query = `
      INSERT INTO price_history (item_id, price, currency, source)
      VALUES (?, ?, ?, ?)
    `;
    const result = this.adapter.execute(query, [itemId, price, currency, source]);
    if (isPromise(result)) await result;
  }

  async getPriceHistory(itemId: number): Promise<PriceHistory[]> {
    const result = this.adapter.query<PriceHistory>(
      'SELECT * FROM price_history WHERE item_id = ? ORDER BY checked_at DESC',
      [itemId]
    );
    return isPromise(result) ? await result : result;
  }

  async getAllForPriceCheck(): Promise<Item[]> {
    const result = this.adapter.query<Item>(
      "SELECT * FROM items WHERE status IN ('wishlist', 'watching')",
      []
    );
    return isPromise(result) ? await result : result;
  }
}
