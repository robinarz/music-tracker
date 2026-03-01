import { Hono } from 'hono';
import { DiscogsService } from '../services/discogs.ts';
import { RakutenService } from '../services/rakuten.ts';
import { getDatabase } from '../db/index.ts';
import { ItemRepository } from '../db/schema.ts';
import { logger } from '../utils/logger.ts';

const app = new Hono();

app.get('/:itemId/current', async (c) => {
  const itemId = parseInt(c.req.param('itemId'));
  
  const db = getDatabase();
  const repo = new ItemRepository(db);
  const item = repo.findById(itemId);

  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  try {
    if (item.source === 'discogs' && item.external_id) {
      const discogsService = new DiscogsService();
      const releaseId = parseInt(item.external_id);

      const prices = await discogsService.getMarketplacePrices(releaseId);
      
      if (prices.length > 0 && item.currency && item.currency !== 'USD') {
        prices[0].currency = item.currency;
      }
      
      return c.json({
        source: 'discogs',
        prices,
        hasResults: prices.length > 0,
        numForSale: prices.length > 0 ? 'Multiple listings available' : undefined,
      });
    }

    if (item.source === 'rakuten' && item.external_id) {
      const rakutenService = new RakutenService();
      const itemInfo = await rakutenService.getItem(item.external_id);
      
      if (itemInfo) {
        return c.json({
          source: 'rakuten',
          prices: [{
            price: itemInfo.itemPrice,
            currency: 'JPY',
            condition: 'New',
            seller: itemInfo.shopName || 'Unknown',
            uri: itemInfo.itemUrl,
          }],
          hasResults: true,
        });
      }
    }

    return c.json({
      source: item.source,
      prices: [],
      hasResults: false,
    });
  } catch (error) {
    logger.error('Failed to fetch current prices', { itemId, error });
    return c.json({ error: 'Failed to fetch prices' }, 500);
  }
});

export default app;
