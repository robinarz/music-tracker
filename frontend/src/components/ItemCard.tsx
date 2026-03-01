import { useState } from 'react';
import type { Item } from '../types';
import { StatusBadge } from './StatusBadge';
import { PriceChart } from './PriceChart';
import { EditItemModal } from './EditItemModal';
import { useUpdateItem, useDeleteItem } from '../hooks/useItems';
import { useCurrentPrices } from '../hooks/useCurrentPrices';

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const [showChart, setShowChart] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPrices, setShowPrices] = useState(false);
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const { data: currentPrices, isLoading: pricesLoading, refetch: refetchPrices } = useCurrentPrices(
    item.id,
    showPrices
  );

  const imageUrl = item.images && item.images.length > 0 ? item.images[0] : null;

  const cycleStatus = () => {
    const statuses: Array<typeof item.status> = ['wishlist', 'watching', 'purchased'];
    const currentIndex = statuses.indexOf(item.status);
    const nextStatus = statuses[(currentIndex + 1) % statuses.length];
    updateItem.mutate({ id: item.id, data: { status: nextStatus } });
  };

  const handleDelete = () => {
    if (confirm(`Delete "${item.title}"?`)) {
      deleteItem.mutate(item.id);
    }
  };

  const formatPrice = (price: number | null, currency: string) => {
    if (price === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
        {imageUrl && (
          <div className="aspect-square w-full overflow-hidden bg-gray-100 dark:bg-gray-700">
            <img
              src={imageUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        
        <div className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white line-clamp-2">
                {item.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{item.artist}</p>
            </div>
            <StatusBadge status={item.status} onClick={cycleStatus} />
          </div>

          <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400 mb-3">
            <div className="flex justify-between">
              <span className="font-medium">Format:</span>
              <span className="uppercase">{item.format}</span>
            </div>
            {item.condition && (
              <div className="flex justify-between">
                <span className="font-medium">Condition:</span>
                <span>{item.condition}</span>
              </div>
            )}
            {item.label && (
              <div className="flex justify-between">
                <span className="font-medium">Label:</span>
                <span className="truncate ml-2">{item.label}</span>
              </div>
            )}
            {item.catalog_number && (
              <div className="flex justify-between">
                <span className="font-medium">Catalog:</span>
                <span>{item.catalog_number}</span>
              </div>
            )}
            {item.country && (
              <div className="flex justify-between">
                <span className="font-medium">Country:</span>
                <span>{item.country}</span>
              </div>
            )}
          </div>

          <div className="mb-3">
            {item.current_price !== null && (
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatPrice(item.current_price, item.currency)}
                </span>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              {item.current_price !== null && (
                <button
                  type="button"
                  onClick={() => setShowChart(true)}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                >
                  History
                </button>
              )}
              {item.external_id && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPrices(!showPrices);
                    if (!showPrices) refetchPrices();
                  }}
                  className="text-sm text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300"
                >
                  {showPrices ? 'Hide' : 'Live Prices'}
                </button>
              )}
            </div>

            {showPrices && (
              <div className="mt-3 p-3 bg-green-50 dark:bg-gray-700 rounded border border-green-200 dark:border-green-800">
                {pricesLoading ? (
                  <div className="text-sm text-gray-600 dark:text-gray-400">Loading current price...</div>
                ) : currentPrices && currentPrices.hasResults ? (
                  <div>
                    <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Lowest Marketplace Price
                    </div>
                    {currentPrices.prices.map((price) => (
                      <div key={`${price.price}-${price.currency}`} className="bg-white dark:bg-gray-600 p-3 rounded border border-green-300 dark:border-green-700">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xl font-bold text-green-700 dark:text-green-400">
                            {formatPrice(price.price, price.currency)}
                          </span>
                          <span className="text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                            Lowest Available
                          </span>
                        </div>
                        {price.shipsFrom && (
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            Release country: {price.shipsFrom}
                          </div>
                        )}
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                          Price from Discogs marketplace (lowest listing)
                        </div>
                        <button
                          type="button"
                          onClick={() => refetchPrices()}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mt-2"
                        >
                          Refresh Price
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-gray-600 dark:text-gray-400">No current listings available</div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
            >
              View on {item.source === 'discogs' ? 'Discogs' : 'Rakuten'}
            </a>
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm font-medium"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {showChart && (
        <PriceChart
          itemId={item.id}
          itemTitle={item.title}
          onClose={() => setShowChart(false)}
        />
      )}

      {showEditModal && (
        <EditItemModal
          item={item}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </>
  );
}
