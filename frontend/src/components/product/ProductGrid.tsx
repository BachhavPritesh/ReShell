import { PackageSearch, WifiOff } from 'lucide-react-native';
import type { ReactElement } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ProductCard } from '@/components/product/ProductCard';
import { useTheme } from '@/theme';
import type { Product } from '@/types';

type ProductGridProps = {
  products: Product[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  ListHeaderComponent?: ReactElement;
  ListFooterComponent?: ReactElement;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
  showStatus?: boolean;
};

export function ProductGrid({
  products,
  loading = false,
  error = false,
  onRetry,
  refreshing = false,
  onRefresh,
  ListHeaderComponent,
  ListFooterComponent,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'New listings are on the way. Try again in a moment.',
  emptyActionLabel,
  onEmptyAction,
  contentContainerStyle,
  testID,
  showStatus = false,
}: ProductGridProps) {
  const { colors, layout, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const availableWidth =
    Math.min(width, layout.maxContentWidth) - layout.gutter * 2;
  const cardWidth = Math.floor((availableWidth - spacing.sm) / 2);

  const emptyContent = loading ? (
    <View style={styles.skeletonGrid}>
      {Array.from({ length: 4 }, (_, index) => (
        <View key={index} style={{ width: cardWidth }}>
          <LoadingSkeleton />
        </View>
      ))}
    </View>
  ) : error ? (
    <EmptyState
      icon={WifiOff}
      title="Could not load listings"
      description="Something went wrong while fetching products. Please try again."
      actionLabel="Retry"
      onAction={onRetry}
    />
  ) : (
    <EmptyState
      icon={PackageSearch}
      title={emptyTitle}
      description={emptyDescription}
      actionLabel={emptyActionLabel}
      onAction={onEmptyAction}
    />
  );

  return (
    <FlatList
      data={loading ? [] : products}
      testID={testID}
      style={styles.list}
      keyExtractor={(item) => item.id}
      numColumns={2}
      renderItem={({ item }) => (
        <View style={{ width: cardWidth, marginBottom: spacing.md }}>
          <ProductCard
            product={item}
            width={cardWidth}
            showStatus={showStatus}
          />
        </View>
      )}
      columnWrapperStyle={styles.row}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      ListEmptyComponent={emptyContent}
      contentContainerStyle={[
        styles.content,
        {
          maxWidth: layout.maxContentWidth,
          paddingHorizontal: layout.gutter,
          paddingBottom: layout.tabBarHeight + spacing.xxl,
        },
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: {
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
  row: { gap: 12 },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 4,
  },
});
