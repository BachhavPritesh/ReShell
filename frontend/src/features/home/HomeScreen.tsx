import { router } from 'expo-router';
import {
  Bell,
  ChevronDown,
  MapPin,
  PackageOpen,
  Sparkles,
  WifiOff,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  AppLogo,
  EmptyState,
  IconButton,
  LoadingSkeleton,
  Screen,
  SearchBar,
  SectionHeader,
} from '@/components/common';
import {
  CategoryCard,
  FeaturedProductCard,
  ProductCard,
} from '@/components/product';
import { LocationSheet } from '@/components/sheets';
import { CATEGORIES } from '@/constants/categories';
import { useProductsQuery } from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useFavoritesStore } from '@/store/favoritesStore';
import {
  selectUnreadCount,
  useNotificationsStore,
} from '@/store/notificationsStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useTheme } from '@/theme';
import type { Category, Product } from '@/types';
import {
  recommendedProducts,
  reorderByCity,
  sortProducts,
} from '@/utils/products';

const FEATURED_WIDTH = 280;
const FEATURED_GAP = 12;
const EMPTY_PRODUCTS: Product[] = [];

type ProductSectionProps = {
  products: Product[];
  cardWidth: number;
};

function ProductSection({ products, cardWidth }: ProductSectionProps) {
  const { layout, spacing } = useTheme();

  return (
    <View
      style={[
        styles.productGrid,
        {
          paddingHorizontal: layout.gutter,
          columnGap: spacing.sm,
          rowGap: spacing.md,
        },
      ]}
    >
      {products.map((product) => (
        <View key={product.id} style={{ width: cardWidth }}>
          <ProductCard product={product} width={cardWidth} />
        </View>
      ))}
    </View>
  );
}

function GridSkeleton({ cardWidth }: { cardWidth: number }) {
  const { layout, spacing } = useTheme();

  return (
    <View
      style={[
        styles.productGrid,
        {
          paddingHorizontal: layout.gutter,
          columnGap: spacing.sm,
          rowGap: spacing.md,
        },
      ]}
    >
      {Array.from({ length: 4 }, (_, index) => (
        <View key={index} style={{ width: cardWidth }}>
          <LoadingSkeleton />
        </View>
      ))}
    </View>
  );
}

export function HomeScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const { width } = useWindowDimensions();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const productsQuery = useProductsQuery();
  const city = usePreferencesStore((state) => state.city);
  const personalizedRecommendations = usePreferencesStore(
    (state) => state.privacy.personalizedRecommendations,
  );
  const favoriteIds = useFavoritesStore((state) => state.ids);
  const unreadNotifications = useNotificationsStore(selectUnreadCount);
  const [locationOpen, setLocationOpen] = useState(false);

  const products = productsQuery.data ?? EMPTY_PRODUCTS;
  const cardWidth = Math.floor(
    (Math.min(width, layout.maxContentWidth) -
      layout.gutter * 2 -
      spacing.sm) /
      2,
  );

  const { featured, recent, recommended } = useMemo(() => {
    const active = products.filter((product) => product.status === 'active');
    const favoriteSet = new Set(favoriteIds);
    const favoriteCategories = Array.from(
      new Set(
        products
          .filter((product) => favoriteSet.has(product.id))
          .map((product) => product.category),
      ),
    );

    return {
      featured: active.filter((product) => product.isFeatured).slice(0, 6),
      recent: reorderByCity(sortProducts(active, 'recent'), city).slice(0, 8),
      recommended: recommendedProducts(
        active,
        personalizedRecommendations ? favoriteCategories : [],
        4,
        currentUserId,
      ),
    };
  }, [city, currentUserId, favoriteIds, personalizedRecommendations, products]);

  const openCategory = useCallback((category: Category) => {
    router.push({
      pathname: '/listing',
      params: { category: category.id },
    });
  }, []);

  const openBrowse = useCallback(() => {
    router.push('/listing');
  }, []);

  const openSearch = useCallback(() => {
    router.push({ pathname: '/listing', params: { focus: '1' } });
  }, []);

  const refresh = useCallback(() => {
    void productsQuery.refetch();
  }, [productsQuery]);

  const hasProducts = products.length > 0;
  const showError = productsQuery.isError;

  return (
    <>
      <Screen
        scroll
        padded={false}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={productsQuery.isRefetching && !productsQuery.isPending}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={[styles.header, { paddingHorizontal: layout.gutter }]}>
          <AppLogo size={28} />
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setLocationOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Change city. Current city ${city}`}
              style={({ pressed }) => [
                styles.cityButton,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radii.full,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <MapPin size={14} color={colors.primary} strokeWidth={2} />
              <Text
                numberOfLines={1}
                style={[typography.captionStrong, { color: colors.textPrimary }]}
              >
                {city}
              </Text>
              <ChevronDown size={14} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>

            <View>
              <IconButton
                icon={<Bell size={21} color={colors.textPrimary} strokeWidth={1.8} />}
                label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
                onPress={() => router.push('/profile/notifications')}
              />
              {unreadNotifications > 0 ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.notificationBadge,
                    {
                      backgroundColor: colors.danger,
                      borderColor: colors.background,
                    },
                  ]}
                >
                  <Text
                    style={[styles.notificationBadgeText, { color: colors.onImage }]}
                  >
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: layout.gutter, marginTop: spacing.md }}>
          <SearchBar onPress={openSearch} />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.categoryRow,
            { paddingHorizontal: layout.gutter, gap: spacing.sm },
          ]}
          style={{ marginTop: spacing.lg }}
        >
          {CATEGORIES.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              onPress={openCategory}
            />
          ))}
        </ScrollView>

        {showError ? (
          <EmptyState
            icon={WifiOff}
            title="Could not load listings"
            description="Something went wrong while fetching products. Please try again."
            actionLabel="Retry"
            onAction={refresh}
          />
        ) : productsQuery.isPending ? (
          <>
            <View style={{ marginTop: spacing.xl, paddingHorizontal: layout.gutter }}>
              <SectionHeader title="Featured finds" />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEnabled={false}
              contentContainerStyle={[
                styles.featuredRow,
                { paddingHorizontal: layout.gutter, gap: spacing.sm },
              ]}
            >
              {Array.from({ length: 3 }, (_, index) => (
                <View key={index} style={{ width: FEATURED_WIDTH }}>
                  <LoadingSkeleton />
                </View>
              ))}
            </ScrollView>
            <View style={{ marginTop: spacing.lg, paddingHorizontal: layout.gutter }}>
              <SectionHeader title="Recently listed" />
            </View>
            <View style={{ marginTop: spacing.md }}>
              <GridSkeleton cardWidth={cardWidth} />
            </View>
          </>
        ) : !hasProducts ? (
          <EmptyState
            icon={PackageOpen}
            title="The marketplace is quiet"
            description="There are no listings right now. Check back soon or refresh the feed."
            actionLabel="Refresh"
            onAction={refresh}
          />
        ) : (
          <>
            {featured.length > 0 ? (
              <>
                <View
                  style={{
                    marginTop: spacing.xl,
                    paddingHorizontal: layout.gutter,
                  }}
                >
                  <SectionHeader
                    title="Featured finds"
                    subtitle="Handpicked pieces worth a second look"
                    actionLabel="See all"
                    onAction={openBrowse}
                  />
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  decelerationRate="fast"
                  snapToInterval={FEATURED_WIDTH + FEATURED_GAP}
                  nestedScrollEnabled
                  contentContainerStyle={[
                    styles.featuredRow,
                    {
                      paddingHorizontal: layout.gutter,
                      gap: FEATURED_GAP,
                      marginTop: spacing.md,
                    },
                  ]}
                >
                  {featured.map((product) => (
                    <FeaturedProductCard
                      key={product.id}
                      product={product}
                      width={FEATURED_WIDTH}
                    />
                  ))}
                </ScrollView>
              </>
            ) : null}

            <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
              <View style={{ paddingHorizontal: layout.gutter }}>
                <SectionHeader
                  title="Recently listed"
                  subtitle={`Fresh picks in ${city} and beyond`}
                  actionLabel="See all"
                  onAction={openBrowse}
                />
              </View>
              <ProductSection products={recent} cardWidth={cardWidth} />
            </View>

            {recommended.length > 0 ? (
              <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
                <View style={{ paddingHorizontal: layout.gutter }}>
                  <SectionHeader
                    title="Recommended for you"
                    subtitle={
                      personalizedRecommendations && favoriteIds.length > 0
                        ? 'Inspired by the pieces you saved'
                        : 'Popular finds people are loving'
                    }
                    actionLabel="Browse all"
                    onAction={openBrowse}
                  />
                </View>
                <ProductSection products={recommended} cardWidth={cardWidth} />
              </View>
            ) : null}

            <View
              style={[styles.endNote, { marginTop: spacing.xl, gap: spacing.xs }]}
            >
              <Sparkles size={16} color={colors.textMuted} strokeWidth={1.8} />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                You’re all caught up. New finds land every day.
              </Text>
            </View>
          </>
        )}
      </Screen>

      <LocationSheet
        visible={locationOpen}
        onClose={() => setLocationOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 8,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cityButton: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    maxWidth: 148,
  },
  notificationBadge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notificationBadgeText: { fontSize: 9, fontWeight: '700' },
  categoryRow: { alignItems: 'flex-start' },
  featuredRow: { alignItems: 'flex-start' },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  endNote: { alignItems: 'center', justifyContent: 'center' },
});
