import { useState } from 'react';
import type { ItemFilters } from '../types';

interface SearchBarProps {
  filters: ItemFilters;
  onFiltersChange: (filters: ItemFilters) => void;
}

export function SearchBar({ filters, onFiltersChange }: SearchBarProps) {
  const [search, setSearch] = useState(filters.search || '');

  const handleSearchChange = (value: string) => {
    setSearch(value);
    onFiltersChange({ ...filters, search: value || undefined });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2">
          <input
            type="text"
            placeholder="Search by title or artist..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <select
            value={filters.format || ''}
            onChange={(e) => onFiltersChange({ ...filters, format: e.target.value as any || undefined })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Formats</option>
            <option value="vinyl">Vinyl</option>
            <option value="cd">CD</option>
          </select>
        </div>

        <div>
          <select
            value={filters.status || ''}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as any || undefined })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Statuses</option>
            <option value="wishlist">Wishlist</option>
            <option value="watching">Watching</option>
            <option value="purchased">Purchased</option>
          </select>
        </div>

        <div>
          <select
            value={filters.source || ''}
            onChange={(e) => onFiltersChange({ ...filters, source: e.target.value as any || undefined })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Sources</option>
            <option value="discogs">Discogs</option>
            <option value="rakuten">Rakuten</option>
          </select>
        </div>

        <div>
          <select
            value={filters.sort_field || 'created_at'}
            onChange={(e) => onFiltersChange({ ...filters, sort_field: e.target.value as any })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="created_at">Date Added</option>
            <option value="price">Price</option>
            <option value="artist">Artist</option>
            <option value="title">Title</option>
            <option value="status">Status</option>
          </select>
        </div>

        <div>
          <select
            value={filters.sort_order || 'desc'}
            onChange={(e) => onFiltersChange({ ...filters, sort_order: e.target.value as any })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>
    </div>
  );
}
