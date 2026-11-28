import { useMutation, useQueryClient } from '@tanstack/react-query';

import { listingService } from '@/services';
import type { CreateListingInput, UpdateListingInput } from '@/types';
import { queryKeys } from '../queryKeys';

function useInvalidateProductQueries() {
  const queryClient = useQueryClient();
  return (productId?: string) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.products });
    queryClient.invalidateQueries({ queryKey: queryKeys.myListings });
    if (productId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.product(productId) });
    }
  };
}

export function useCreateListingMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: (input: CreateListingInput) => listingService.create(input),
    onSuccess: (product) => invalidate(product.id),
  });
}

export function useUpdateListingMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateListingInput }) =>
      listingService.update(id, patch),
    onSuccess: (product) => invalidate(product.id),
  });
}

export function useDeleteListingMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: (id: string) => listingService.remove(id),
    onSuccess: () => invalidate(),
  });
}

export function useMarkSoldMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: (id: string) => listingService.markSold(id),
    onSuccess: (product) => invalidate(product.id),
  });
}

export function useRelistMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: (id: string) => listingService.relist(id),
    onSuccess: (product) => invalidate(product.id),
  });
}

export function useDeactivateListingMutation() {
  const invalidate = useInvalidateProductQueries();
  return useMutation({
    mutationFn: (id: string) => listingService.deactivate(id),
    onSuccess: (product) => invalidate(product.id),
  });
}
