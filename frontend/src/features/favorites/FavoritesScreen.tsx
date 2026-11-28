import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Screen } from '@/components/common/Screen';
import { ProductGrid } from '@/components/product/ProductGrid';
import { useFavoriteProducts } from '@/hooks';
import { favoritesService } from '@/services/favoritesService';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';

export function FavoritesScreen() {
  const { spacing } = useTheme();
  const { products, isPending, isError, isRefetching, refetch } =
    useFavoriteProducts();
  const ids = useFavoritesStore((state) => state.ids);
  const showToast = useToastStore((state) => state.show);
  const previousIdsRef = useRef(ids);

  // ProductCard toggles favorites internally, so watch the ID list to offer Undo.
  useEffect(() => {
    const previousIds = previousIdsRef.current;
    previousIdsRef.current = ids;

    if (ids.length >= previousIds.length) return;

    showToast({
      message: 'Removed from favorites',
      actionLabel: 'Undo',
      onAction: () => {
        // Restore the snapshot so Undo keeps the original grid order.
        const removed = previousIds.filter((id) => !ids.includes(id));
        useFavoritesStore.setState({ ids: previousIds });
        for (const id of removed) void favoritesService.add(id);
      },
    });
  }, [ids, showToast]);

  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const browse = useCallback(() => {
    router.push('/listing');
  }, []);

  const count = isPending || isError ? ids.length : products.length;
  const subtitle = `${count} ${count === 1 ? 'saved item' : 'saved items'}`;
  const showEmpty = !isPending && !isError && products.length === 0;

  return (
    <Screen padded={false}>
      <AppHeader variant="title" title="Favorites" subtitle={subtitle} />
      {showEmpty ? (
        <View style={styles.empty}>
          <EmptyState
            icon={Heart}
            title="No favorites yet"
            description="Save the pieces you love and they will be waiting for you here."
            actionLabel="Browse products"
            onAction={browse}
          />
        </View>
      ) : (
        <View style={styles.content}>
          <ProductGrid
            products={products}
            loading={isPending}
            error={isError}
            onRetry={refresh}
            refreshing={isRefetching && !isPending}
            onRefresh={refresh}
            showStatus
            contentContainerStyle={{ paddingTop: spacing.sm }}
            testID="favorites-grid"
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center' },
});
