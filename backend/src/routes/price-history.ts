import { Hono } from 'hono';
import { getDatabase } from '../db/index.ts';
import { ItemRepository } from '../db/schema.ts';

const app = new Hono();

app.get('/:itemId', async (c) => {
  const db = getDatabase();
  const repo = new ItemRepository(db);
  const itemId = parseInt(c.req.param('itemId'));

  const item = repo.findById(itemId);
  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  const history = repo.getPriceHistory(itemId);
  return c.json(history);
});

export default app;
