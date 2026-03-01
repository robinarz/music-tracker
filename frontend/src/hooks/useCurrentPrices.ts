import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function useCurrentPrices(itemId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ['current-prices', itemId],
    queryFn: () => api.prices.getCurrentPrices(itemId),
    enabled: enabled && !!itemId,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  });
}
