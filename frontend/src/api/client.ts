import type {
  Item,
  CreateItemInput,
  UpdateItemInput,
  ItemFilters,
  PriceHistory,
  DiscogsSearchResult,
  RakutenSearchResult,
} from '../types';

const API_BASE = '/api';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export const api = {
  items: {
    list: (filters?: ItemFilters): Promise<Item[]> => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            params.append(key, String(value));
          }
        });
      }
      const query = params.toString();
      return fetchApi<Item[]>(`/items${query ? `?${query}` : ''}`);
    },

    get: (id: number): Promise<Item> => {
      return fetchApi<Item>(`/items/${id}`);
    },

    create: (data: CreateItemInput): Promise<Item> => {
      return fetchApi<Item>('/items', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: (id: number, data: UpdateItemInput): Promise<Item> => {
      return fetchApi<Item>(`/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    delete: (id: number): Promise<{ success: boolean }> => {
      return fetchApi<{ success: boolean }>(`/items/${id}`, {
        method: 'DELETE',
      });
    },
  },

  priceHistory: {
    get: (itemId: number): Promise<PriceHistory[]> => {
      return fetchApi<PriceHistory[]>(`/price-history/${itemId}`);
    },
  },

  search: {
    discogs: (query: string): Promise<DiscogsSearchResult[]> => {
      return fetchApi<DiscogsSearchResult[]>(`/search/discogs?q=${encodeURIComponent(query)}`);
    },

    rakuten: (query: string): Promise<RakutenSearchResult[]> => {
      return fetchApi<RakutenSearchResult[]>(`/search/rakuten?q=${encodeURIComponent(query)}`);
    },
  },

  monitor: {
    run: (): Promise<{ checked: number; updated: number }> => {
      return fetchApi<{ checked: number; updated: number }>('/monitor/run', {
        method: 'POST',
      });
    },

    status: (): Promise<{ last_check: string | null; next_check: string | null }> => {
      return fetchApi<{ last_check: string | null; next_check: string | null }>('/monitor/status');
    },
  },

  prices: {
    getCurrentPrices: (itemId: number): Promise<{
      source: string;
      prices: Array<{
        price: number;
        currency: string;
        shipping?: number;
        total?: number;
        condition: string;
        seller: string;
        shipsFrom?: string;
        uri: string;
      }>;
      hasResults: boolean;
    }> => {
      return fetchApi(`/prices/${itemId}/current`);
    },
  },
};
