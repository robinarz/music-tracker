import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function usePriceHistory(itemId: number) {
  return useQuery({
    queryKey: ['price-history', itemId],
    queryFn: () => api.priceHistory.get(itemId),
    enabled: !!itemId,
  });
}
