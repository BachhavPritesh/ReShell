import { useQuery } from '@tanstack/react-query';

import { productService } from '@/services';
import { queryKeys } from '../queryKeys';

export function useFavoriteProducts() {
  const query = useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: productService.getWishlistProducts,
    staleTime: 15_000,
  });

  return { ...query, products: query.data ?? [] };
}
