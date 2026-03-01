import { Hono } from 'hono';
import { DiscogsService } from '../services/discogs.ts';
import { RakutenService } from '../services/rakuten.ts';
import { logger } from '../utils/logger.ts';

const app = new Hono();

app.get('/discogs', async (c) => {
  const query = c.req.query('q');
  
  if (!query) {
    return c.json({ error: 'Query parameter "q" is required' }, 400);
  }

  try {
    const service = new DiscogsService();
    const results = await service.search(query);
    return c.json(results);
  } catch (error) {
    logger.error('Discogs search failed', { query, error });
    return c.json({ error: 'Search failed' }, 500);
  }
});

app.get('/discogs/:releaseId', async (c) => {
  const releaseId = parseInt(c.req.param('releaseId'));

  try {
    const service = new DiscogsService();
    const release = await service.getRelease(releaseId);
    const priceInfo = await service.getLowestPrice(releaseId);

    return c.json({
      release,
      price: priceInfo,
    });
  } catch (error) {
    logger.error('Discogs release fetch failed', { releaseId, error });
    return c.json({ error: 'Failed to fetch release' }, 500);
  }
});

app.get('/rakuten', async (c) => {
  const query = c.req.query('q');
  
  if (!query) {
    return c.json({ error: 'Query parameter "q" is required' }, 400);
  }

  try {
    const service = new RakutenService();
    const results = await service.search(query);
    return c.json(results);
  } catch (error) {
    logger.error('Rakuten search failed', { query, error });
    return c.json({ error: 'Search failed' }, 500);
  }
});

app.get('/rakuten/:itemCode', async (c) => {
  const itemCode = c.req.param('itemCode');

  try {
    const service = new RakutenService();
    const item = await service.getItem(itemCode);

    if (!item) {
      return c.json({ error: 'Item not found' }, 404);
    }

    return c.json(item);
  } catch (error) {
    logger.error('Rakuten item fetch failed', { itemCode, error });
    return c.json({ error: 'Failed to fetch item' }, 500);
  }
});

export default app;
