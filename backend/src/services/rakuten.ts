import { config } from '../config.ts';
import { logger } from '../utils/logger.ts';
import { RateLimiter } from '../utils/rate-limiter.ts';
import type { RakutenSearchResult } from '../types/index.ts';

const rateLimiter = new RateLimiter({
  maxRequests: 100,
  windowMs: 60000,
});

interface RakutenSearchResponse {
  Items?: Array<{
    Item: {
      itemCode: string;
      itemName: string;
      itemPrice: number;
      itemCaption: string;
      itemUrl: string;
      mediumImageUrls?: Array<{ imageUrl: string }>;
      shopName?: string;
    };
  }>;
}

interface RakutenItemResponse {
  Items?: Array<{
    Item: {
      itemCode: string;
      itemName: string;
      itemPrice: number;
      itemCaption: string;
      itemUrl: string;
      mediumImageUrls?: Array<{ imageUrl: string }>;
      shopName?: string;
    };
  }>;
}

export class RakutenService {
  private baseUrl = 'https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706';

  private async fetch<T>(params: Record<string, string>): Promise<T> {
    if (!config.rakuten.appId) {
      throw new Error('Rakuten API application ID not configured');
    }

    const canProceed = await rateLimiter.checkLimit('rakuten');
    if (!canProceed) {
      const retryAfter = rateLimiter.getRetryAfter('rakuten');
      logger.warn('Rakuten rate limit reached', { retryAfter });
      throw new Error(`Rate limit exceeded. Retry after ${retryAfter}ms`);
    }

    const queryParams = new URLSearchParams({
      applicationId: config.rakuten.appId,
      formatVersion: '2',
      ...params,
    });

    if (config.rakuten.affiliateId) {
      queryParams.set('affiliateId', config.rakuten.affiliateId);
    }

    const url = `${this.baseUrl}?${queryParams.toString()}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Rakuten API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      logger.error('Rakuten API request failed', { url, error });
      throw error;
    }
  }

  async search(query: string, genre?: string): Promise<RakutenSearchResult[]> {
    const params: Record<string, string> = {
      keyword: query,
      hits: '20',
      sort: 'standard',
    };

    if (genre) {
      params.genreId = genre;
    }

    const response = await this.fetch<RakutenSearchResponse>(params);

    if (!response.Items || response.Items.length === 0) {
      return [];
    }

    return response.Items.map((item) => ({
      itemCode: item.Item.itemCode,
      itemName: item.Item.itemName,
      itemPrice: item.Item.itemPrice,
      itemCaption: item.Item.itemCaption,
      itemUrl: item.Item.itemUrl,
      mediumImageUrls: item.Item.mediumImageUrls,
      shopName: item.Item.shopName,
    }));
  }

  async getItem(itemCode: string): Promise<RakutenSearchResult | null> {
    try {
      const response = await this.fetch<RakutenItemResponse>({
        itemCode,
      });

      if (!response.Items || response.Items.length === 0) {
        return null;
      }

      const item = response.Items[0].Item;
      return {
        itemCode: item.itemCode,
        itemName: item.itemName,
        itemPrice: item.itemPrice,
        itemCaption: item.itemCaption,
        itemUrl: item.itemUrl,
        mediumImageUrls: item.mediumImageUrls,
        shopName: item.shopName,
      };
    } catch (error) {
      logger.warn('Failed to fetch Rakuten item', { itemCode, error });
      return null;
    }
  }

  async getPrice(itemCode: string): Promise<{ price: number; currency: string } | null> {
    const item = await this.getItem(itemCode);
    
    if (!item) {
      return null;
    }

    return {
      price: item.itemPrice,
      currency: 'JPY',
    };
  }
}
