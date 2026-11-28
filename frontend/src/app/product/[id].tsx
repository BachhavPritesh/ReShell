import { useLocalSearchParams } from 'expo-router';

import { ProductDetailsScreen } from '@/features/products/ProductDetailsScreen';

export default function ProductDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductDetailsScreen id={typeof id === 'string' ? id : undefined} />;
}
