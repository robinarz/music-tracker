import { Hono } from 'hono';
import { PriceMonitorService } from '../services/price-monitor.ts';

const app = new Hono();
let monitorService: PriceMonitorService | null = null;

export function initializeMonitor(service: PriceMonitorService): void {
  monitorService = service;
}

app.post('/run', async (c) => {
  if (!monitorService) {
    return c.json({ error: 'Monitor service not initialized' }, 500);
  }

  try {
    const result = await monitorService.checkPrices();
    return c.json(result);
  } catch (error) {
    return c.json({ error: 'Price check failed' }, 500);
  }
});

app.get('/status', async (c) => {
  if (!monitorService) {
    return c.json({ error: 'Monitor service not initialized' }, 500);
  }

  const status = monitorService.getStatus();
  return c.json(status);
});

export default app;
