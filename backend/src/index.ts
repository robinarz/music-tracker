import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger as honoLogger } from 'hono/logger';
import { config } from './config.ts';
import { logger } from './utils/logger.ts';
import { runMigrations } from './db/migrations.ts';
import { PriceMonitorService } from './services/price-monitor.ts';
import itemsRouter from './routes/items.ts';
import priceHistoryRouter from './routes/price-history.ts';
import searchRouter from './routes/search.ts';
import monitorRouter, { initializeMonitor } from './routes/monitor.ts';
import pricesRouter from './routes/prices.ts';

const app = new Hono();

app.use('*', cors());
app.use('*', honoLogger());

app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.route('/api/items', itemsRouter);
app.route('/api/price-history', priceHistoryRouter);
app.route('/api/search', searchRouter);
app.route('/api/monitor', monitorRouter);
app.route('/api/prices', pricesRouter);

app.notFound((c) => {
  return c.json({ error: 'Not found' }, 404);
});

app.onError((err, c) => {
  logger.error('Unhandled error', err);
  return c.json({ error: 'Internal server error' }, 500);
});

function startServer(): void {
  try {
    logger.info('Running database migrations...');
    runMigrations();

    logger.info('Initializing price monitor service...');
    const monitorService = new PriceMonitorService();
    initializeMonitor(monitorService);
    monitorService.start();

    logger.info(`Starting server on port ${config.port}...`);
    
    Bun.serve({
      fetch: app.fetch,
      port: config.port,
    });

    logger.info(`Server running on http://localhost:${config.port}`);
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

startServer();
