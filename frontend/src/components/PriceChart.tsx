import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { usePriceHistory } from '../hooks/usePriceHistory';

interface PriceChartProps {
  itemId: number;
  itemTitle: string;
  onClose: () => void;
}

export function PriceChart({ itemId, itemTitle, onClose }: PriceChartProps) {
  const { data: history, isLoading } = usePriceHistory(itemId);

  const chartData = history?.map((entry) => ({
    date: new Date(entry.checked_at).toLocaleDateString(),
    price: entry.price,
  })).reverse() || [];

  const minPrice = history && history.length > 0
    ? Math.min(...history.map((h) => h.price))
    : 0;

  const maxPrice = history && history.length > 0
    ? Math.max(...history.map((h) => h.price))
    : 0;

  const avgPrice = history && history.length > 0
    ? history.reduce((sum, h) => sum + h.price, 0) / history.length
    : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{itemTitle}</h2>
            <p className="text-gray-600 dark:text-gray-400">Price History</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
          >
            &times;
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-600 dark:text-gray-400">Loading...</div>
          </div>
        ) : history && history.length > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="text-sm text-gray-600 dark:text-gray-400">Current Price</div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {history[0].price.toFixed(2)} {history[0].currency}
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                <div className="text-sm text-gray-600 dark:text-gray-400">Lowest Price</div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {minPrice.toFixed(2)} {history[0].currency}
                </div>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                <div className="text-sm text-gray-600 dark:text-gray-400">Average Price</div>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {avgPrice.toFixed(2)} {history[0].currency}
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[Math.floor(minPrice * 0.9), Math.ceil(maxPrice * 1.1)]} />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </>
        ) : (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-600 dark:text-gray-400">No price history available</div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
