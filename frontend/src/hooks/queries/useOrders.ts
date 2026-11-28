import { useQuery } from '@tanstack/react-query';

import { orderService } from '@/services';
import { queryKeys } from '../queryKeys';

export function useOrdersQuery(role?: 'buyer' | 'seller') {
  return useQuery({
    queryKey: queryKeys.ordersByRole(role),
    queryFn: () => orderService.list(role ? { role } : undefined),
    staleTime: 10_000,
  });
}
