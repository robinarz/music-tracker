import { config } from '../config.ts';
import { logger } from '../utils/logger.ts';
import { RateLimiter } from '../utils/rate-limiter.ts';
import type { DiscogsSearchResult, DiscogsRelease } from '../types/index.ts';

const rateLimiter = new RateLimiter({
  maxRequests: 55,
  windowMs: 60000,
});

interface DiscogsSearchResponse {
  results: Array<{
    id: number;
    title: string;
    country?: string;
    label?: string[];
    catno?: string;
    year?: string;
    format?: string[];
    cover_image?: string;
    thumb?: string;
  }>;
}

interface DiscogsReleaseResponse {
  id: number;
  title: string;
  artists: Array<{ name: string }>;
  labels?: Array<{ name: string; catno: string }>;
  year?: number;
  formats?: Array<{ name: string; descriptions?: string[] }>;
  images?: Array<{ uri: string; type: string }>;
  lowest_price?: number;
  num_for_sale?: number;
  uri?: string;
  country?: string;
}

interface DiscogsMarketplaceResponse {
  listings: Array<{
    id: number;
    price: { value: number; currency: string };
    shipping_price?: { value: number; currency: string };
    condition: string;
    sleeve_condition?: string;
    uri: string;
    seller: {
      username: string;
      shipping: string;
    };
    ships_from?: string;
  }>;
}

interface DetailedPrice {
  price: number;
  currency: string;
  shipping?: number;
  total?: number;
  condition: string;
  seller: string;
  shipsFrom?: string;
  uri: string;
}

export class DiscogsService {
  private baseUrl = 'https://api.discogs.com';

  private async fetch<T>(endpoint: string): Promise<T> {
    if (!config.discogs.token) {
      throw new Error('Discogs API token not configured');
    }

    const canProceed = await rateLimiter.checkLimit('discogs');
    if (!canProceed) {
      const retryAfter = rateLimiter.getRetryAfter('discogs');
      logger.warn('Discogs rate limit reached', { retryAfter });
      throw new Error(`Rate limit exceeded. Retry after ${retryAfter}ms`);
    }

    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': config.discogs.userAgent,
          'Authorization': `Discogs token=${config.discogs.token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Discogs API error', { 
          url, 
          status: response.status, 
          statusText: response.statusText,
          errorBody: errorText 
        });
        throw new Error(`Discogs API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      logger.error('Discogs API request failed', { 
        url, 
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  }

  async search(query: string, type: 'release' | 'master' = 'release'): Promise<DiscogsSearchResult[]> {
    const encodedQuery = encodeURIComponent(query);
    const response = await this.fetch<DiscogsSearchResponse>(
      `/database/search?q=${encodedQuery}&type=${type}&per_page=20`
    );

    return response.results.map((result) => {
      const artistMatch = result.title.match(/^(.+?)\s*-\s*(.+)$/);
      const artist = artistMatch ? artistMatch[1] : 'Unknown Artist';
      const title = artistMatch ? artistMatch[2] : result.title;

      return {
        id: result.id,
        title,
        artist,
        country: result.country,
        label: result.label,
        catalog_number: result.catno,
        year: result.year,
        format: result.format,
        cover_image: result.cover_image,
        thumb: result.thumb,
      };
    });
  }

  async getRelease(releaseId: number): Promise<DiscogsRelease> {
    const response = await this.fetch<DiscogsReleaseResponse>(`/releases/${releaseId}`);
    return response;
  }

  async getMarketplacePrices(releaseId: number): Promise<DetailedPrice[]> {
    try {
      const release = await this.getRelease(releaseId);
      
      if (!release.lowest_price) {
        return [];
      }

      return [{
        price: release.lowest_price,
        currency: 'USD',
        condition: 'Various',
        seller: 'Discogs Marketplace',
        shipsFrom: release.country,
        uri: `https://www.discogs.com/sell/release/${releaseId}`,
      }];
    } catch (error) {
      logger.warn('Failed to fetch marketplace prices', { releaseId, error });
      return [];
    }
  }
}
