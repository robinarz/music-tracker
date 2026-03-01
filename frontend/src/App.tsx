import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SearchBar } from './components/SearchBar';
import { ItemGrid } from './components/ItemGrid';
import { AddItemModal } from './components/AddItemModal';
import { useItems } from './hooks/useItems';
import { useDarkMode } from './hooks/useDarkMode';
import type { ItemFilters } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const [filters, setFilters] = useState<ItemFilters>({
    sort_field: 'created_at',
    sort_order: 'desc',
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [isDark, setIsDark] = useDarkMode();

  const { data: items = [], isLoading } = useItems(filters);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Vinyl & CD Tracker</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Track your collection from Discogs and Rakuten</p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsDark(!isDark)}
                className="px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 font-medium"
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? '☀️' : '🌙'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Add Item
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <SearchBar filters={filters} onFiltersChange={setFilters} />
        
        <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
          Showing {items.length} {items.length === 1 ? 'item' : 'items'}
        </div>

        <ItemGrid items={items} isLoading={isLoading} />
      </main>

      {showAddModal && <AddItemModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
