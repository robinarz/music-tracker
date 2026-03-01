import { getDatabase } from '../db/index.ts';
import { ItemRepository } from '../db/schema.ts';
import { DiscogsService } from './discogs.ts';
import { RakutenService } from './rakuten.ts';
import { logger } from '../utils/logger.ts';
import { config } from '../config.ts';
import type { MonitorStatus } from '../types/index.ts';

export class PriceMonitorService {
  private itemRepo: ItemRepository;
  private discogsService: DiscogsService;
  private rakutenService: RakutenService;
  private intervalId: Timer | null = null;
  private lastCheck: Date | null = null;

  constructor() {
    const db = getDatabase();
    this.itemRepo = new ItemRepository(db);
    this.discogsService = new DiscogsService();
    this.rakutenService = new RakutenService();
  }

  async checkPrices(): Promise<{ checked: number; updated: number }> {
    logger.info('Starting price check');
    
    const items = this.itemRepo.getAllForPriceCheck();
    let checkedCount = 0;
    let updatedCount = 0;

    for (const item of items) {
      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        let priceInfo: { price: number; currency: string } | null = null;

        if (item.source === 'discogs' && item.external_id) {
          const prices = await this.discogsService.getMarketplacePrices(parseInt(item.external_id));
          if (prices.length > 0) {
            priceInfo = {
              price: prices[0].price,
              currency: prices[0].currency,
            };
          }
        } else if (item.source === 'rakuten' && item.external_id) {
          priceInfo = await this.rakutenService.getPrice(item.external_id);
        }

        checkedCount++;

        if (priceInfo && priceInfo.price !== item.current_price) {
          this.itemRepo.update(item.id, {
            current_price: priceInfo.price,
            currency: priceInfo.currency,
          });
          updatedCount++;
          
          logger.info('Price updated', {
            itemId: item.id,
            title: item.title,
            oldPrice: item.current_price,
            newPrice: priceInfo.price,
            currency: priceInfo.currency,
          });
        }
      } catch (error) {
        logger.error('Failed to check price for item', {
          itemId: item.id,
          title: item.title,
          error,
        });
      }
    }

    this.lastCheck = new Date();
    
    logger.info('Price check completed', {
      checked: checkedCount,
      updated: updatedCount,
    });

    return { checked: checkedCount, updated: updatedCount };
  }

  start(): void {
    if (!config.priceCheck.enabled) {
      logger.info('Price monitoring is disabled');
      return;
    }

    if (this.intervalId) {
      logger.warn('Price monitoring is already running');
      return;
    }

    logger.info('Starting price monitoring', {
      interval: config.priceCheck.interval,
    });

    this.intervalId = setInterval(() => {
      this.checkPrices().catch((error) => {
        logger.error('Price check failed', error);
      });
    }, config.priceCheck.interval);

    this.checkPrices().catch((error) => {
      logger.error('Initial price check failed', error);
    });
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('Price monitoring stopped');
    }
  }

  getStatus(): MonitorStatus {
    const nextCheck = this.lastCheck
      ? new Date(this.lastCheck.getTime() + config.priceCheck.interval).toISOString()
      : null;

    return {
      last_check: this.lastCheck?.toISOString() || null,
      items_checked: 0,
      items_updated: 0,
      next_check: nextCheck,
    };
  }
}
