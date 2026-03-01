import { Database } from 'bun:sqlite';
import type {
  Item,
  PriceHistory,
  CreateItemInput,
  UpdateItemInput,
  ItemFilters,
  ItemSort,
} from '../types/index.ts';

export class ItemRepository {
  constructor(private db: Database) {}

  findAll(filters?: ItemFilters, sort?: ItemSort): Item[] {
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

    return this.db.query<Item, unknown[]>(query).all(...params);
  }

  findById(id: number): Item | null {
    return this.db.query<Item, [number]>('SELECT * FROM items WHERE id = ?').get(id) || null;
  }

  create(input: CreateItemInput): Item {
    const images = input.images ? JSON.stringify(input.images) : null;
    
    const stmt = this.db.prepare(`
      INSERT INTO items (
        title, artist, format, condition, current_price, currency, country, url,
        source, external_id, images, label, catalog_number, release_date,
        status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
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
      input.notes || null
    );

    const id = this.db.query<{ id: number }, []>('SELECT last_insert_rowid() as id').get()!.id;
    
    if (input.current_price) {
      this.addPriceHistory(id, input.current_price, input.source, input.currency || 'USD');
    }

    return this.findById(id)!;
  }

  update(id: number, input: UpdateItemInput): Item | null {
    const item = this.findById(id);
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
        this.addPriceHistory(id, input.current_price, item.source, input.currency || item.currency);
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

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const query = `UPDATE items SET ${updates.join(', ')} WHERE id = ?`;
    this.db.prepare(query).run(...params);

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM items WHERE id = ?').run(id);
    return result.changes > 0;
  }

  addPriceHistory(itemId: number, price: number, source: string, currency: string): void {
    this.db.prepare(`
      INSERT INTO price_history (item_id, price, currency, source)
      VALUES (?, ?, ?, ?)
    `).run(itemId, price, currency, source);
  }

  getPriceHistory(itemId: number): PriceHistory[] {
    return this.db.query<PriceHistory, [number]>(
      'SELECT * FROM price_history WHERE item_id = ? ORDER BY checked_at DESC'
    ).all(itemId);
  }

  getAllForPriceCheck(): Item[] {
    return this.db.query<Item, []>(
      "SELECT * FROM items WHERE status IN ('wishlist', 'watching')"
    ).all();
  }
}
