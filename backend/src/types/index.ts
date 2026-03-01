export type ItemFormat = 'vinyl' | 'cd';
export type ItemStatus = 'wishlist' | 'watching' | 'purchased';
export type ItemSource = 'discogs' | 'rakuten';

export interface Item {
  id: number;
  title: string;
  artist: string;
  format: ItemFormat;
  condition: string | null;
  current_price: number | null;
  currency: string;
  country: string | null;
  url: string;
  source: ItemSource;
  external_id: string | null;
  images: string | null;
  label: string | null;
  catalog_number: string | null;
  release_date: string | null;
  status: ItemStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PriceHistory {
  id: number;
  item_id: number;
  price: number;
  currency: string;
  checked_at: string;
  source: ItemSource;
}

export interface CreateItemInput {
  title: string;
  artist: string;
  format: ItemFormat;
  condition?: string;
  current_price?: number;
  currency?: string;
  country?: string;
  url: string;
  source: ItemSource;
  external_id?: string;
  images?: string[];
  label?: string;
  catalog_number?: string;
  release_date?: string;
  status?: ItemStatus;
  notes?: string;
}

export interface UpdateItemInput {
  title?: string;
  artist?: string;
  format?: ItemFormat;
  condition?: string;
  current_price?: number;
  currency?: string;
  country?: string;
  url?: string;
  images?: string[];
  label?: string;
  catalog_number?: string;
  release_date?: string;
  status?: ItemStatus;
  notes?: string;
}

export interface ItemFilters {
  format?: ItemFormat;
  status?: ItemStatus;
  source?: ItemSource;
  min_price?: number;
  max_price?: number;
  search?: string;
}

export interface ItemSort {
  field: 'price' | 'created_at' | 'artist' | 'title' | 'status';
  order: 'asc' | 'desc';
}

export interface DiscogsSearchResult {
  id: number;
  title: string;
  artist: string;
  country?: string;
  label?: string[];
  catalog_number?: string;
  year?: string;
  format?: string[];
  cover_image?: string;
  thumb?: string;
}

export interface DiscogsRelease {
  id: number;
  title: string;
  artists: Array<{ name: string }>;
  labels?: Array<{ name: string; catno: string }>;
  year?: number;
  formats?: Array<{ name: string; descriptions?: string[] }>;
  images?: Array<{ uri: string; type: string }>;
  lowest_price?: number;
  uri?: string;
}

export interface RakutenSearchResult {
  itemCode: string;
  itemName: string;
  itemPrice: number;
  itemCaption: string;
  itemUrl: string;
  mediumImageUrls?: Array<{ imageUrl: string }>;
  shopName?: string;
}

export interface MonitorStatus {
  last_check: string | null;
  items_checked: number;
  items_updated: number;
  next_check: string | null;
}
