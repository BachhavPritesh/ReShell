import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { productService } from '@/services';
import type { ProductFilters, SortOption } from '@/types';
import { queryKeys } from '../queryKeys';

export function useProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: productService.getAll,
    staleTime: 30_000,
  });
}

export function useProductSearchQuery(
  filters: ProductFilters,
  sort: SortOption,
) {
  return useQuery({
    queryKey: queryKeys.productSearch(filters, sort),
    queryFn: () => productService.search(filters, sort),
    staleTime: 15_000,
  });
}

export function useMyListingsQuery() {
  return useQuery({
    queryKey: queryKeys.myListings,
    queryFn: productService.getMyListings,
    staleTime: 15_000,
  });
}

export function useProductQuery(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? 'unknown'),
    queryFn: () => productService.getById(id as string),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useSellerQuery(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.seller(id ?? 'unknown'),
    queryFn: () => productService.getSeller(id as string),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useIncrementViewsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => productService.incrementViews(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.product(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
    },
  });
}
