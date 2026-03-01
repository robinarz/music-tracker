import { Hono } from 'hono';
import { z } from 'zod';
import { getDatabase } from '../db/index.ts';
import { ItemRepository } from '../db/schema.ts';
import type { ItemFilters, ItemSort } from '../types/index.ts';

const app = new Hono();

const createItemSchema = z.object({
  title: z.string().min(1),
  artist: z.string().min(1),
  format: z.enum(['vinyl', 'cd']),
  condition: z.string().optional(),
  current_price: z.number().optional(),
  currency: z.string().optional(),
  country: z.string().optional(),
  url: z.string().url(),
  source: z.enum(['discogs', 'rakuten']),
  external_id: z.string().optional(),
  images: z.array(z.string()).optional(),
  label: z.string().optional(),
  catalog_number: z.string().optional(),
  release_date: z.string().optional(),
  status: z.enum(['wishlist', 'watching', 'purchased']).optional(),
  notes: z.string().optional(),
});

const updateItemSchema = createItemSchema.partial().omit({ source: true });

app.get('/', async (c) => {
  const db = getDatabase();
  const repo = new ItemRepository(db);

  const filters: ItemFilters = {
    format: c.req.query('format') as 'vinyl' | 'cd' | undefined,
    status: c.req.query('status') as 'wishlist' | 'watching' | 'purchased' | undefined,
    source: c.req.query('source') as 'discogs' | 'rakuten' | undefined,
    min_price: c.req.query('min_price') ? parseFloat(c.req.query('min_price')!) : undefined,
    max_price: c.req.query('max_price') ? parseFloat(c.req.query('max_price')!) : undefined,
    search: c.req.query('search') || undefined,
  };

  const sort: ItemSort | undefined = c.req.query('sort_field')
    ? {
        field: c.req.query('sort_field') as ItemSort['field'],
        order: (c.req.query('sort_order') as 'asc' | 'desc') || 'desc',
      }
    : undefined;

  const items = repo.findAll(filters, sort);
  
  const itemsWithParsedImages = items.map((item) => ({
    ...item,
    images: item.images ? JSON.parse(item.images) : null,
  }));

  return c.json(itemsWithParsedImages);
});

app.get('/:id', async (c) => {
  const db = getDatabase();
  const repo = new ItemRepository(db);
  const id = parseInt(c.req.param('id'));

  const item = repo.findById(id);
  
  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  return c.json({
    ...item,
    images: item.images ? JSON.parse(item.images) : null,
  });
});

app.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const data = createItemSchema.parse(body);

    const db = getDatabase();
    const repo = new ItemRepository(db);
    const item = repo.create(data);

    return c.json({
      ...item,
      images: item.images ? JSON.parse(item.images) : null,
    }, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Validation error', details: error.errors }, 400);
    }
    return c.json({ error: 'Internal server error' }, 500);
  }
});

app.put('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'));
    const body = await c.req.json();
    const data = updateItemSchema.parse(body);

    const db = getDatabase();
    const repo = new ItemRepository(db);
    const item = repo.update(id, data);

    if (!item) {
      return c.json({ error: 'Item not found' }, 404);
    }

    return c.json({
      ...item,
      images: item.images ? JSON.parse(item.images) : null,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Validation error', details: error.errors }, 400);
    }
    return c.json({ error: 'Internal server error' }, 500);
  }
});

app.delete('/:id', async (c) => {
  const db = getDatabase();
  const repo = new ItemRepository(db);
  const id = parseInt(c.req.param('id'));

  const deleted = repo.delete(id);

  if (!deleted) {
    return c.json({ error: 'Item not found' }, 404);
  }

  return c.json({ success: true });
});

export default app;
