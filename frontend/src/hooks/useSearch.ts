import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function useDiscogsSearch(query: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['discogs-search', query],
    queryFn: () => api.search.discogs(query),
    enabled: enabled && query.length > 0,
  });
}

export function useRakutenSearch(query: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['rakuten-search', query],
    queryFn: () => api.search.rakuten(query),
    enabled: enabled && query.length > 0,
  });
}
