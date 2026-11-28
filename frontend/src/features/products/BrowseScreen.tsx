import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpDown, SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AppHeader,
  FilterChip,
  IconButton,
  Screen,
  SearchBar,
} from '@/components/common';
import { ProductGrid } from '@/components/product';
import { FilterBottomSheet, SortSheet } from '@/components/sheets';
import { CATEGORIES } from '@/constants/categories';
import { SORT_OPTIONS } from '@/constants/config';
import { useDebouncedValue, useProductSearchQuery } from '@/hooks';
import { useTheme } from '@/theme';
import type { CategoryId, ProductFilters, SortOption } from '@/types';
import { formatINR } from '@/utils/format';
import { DEFAULT_FILTERS } from '@/utils/products';

function parseCategory(value: string | string[] | undefined): CategoryId | undefined {
  const candidate = typeof value === 'string' ? value : undefined;
  return CATEGORIES.some((category) => category.id === candidate)
    ? (candidate as CategoryId)
    : undefined;
}

function priceRangeLabel(minPrice?: number, maxPrice?: number): string | null {
  if (minPrice !== undefined && maxPrice !== undefined) {
    return `${formatINR(minPrice)} – ${formatINR(maxPrice)}`;
  }
  if (minPrice !== undefined) return `From ${formatINR(minPrice)}`;
  if (maxPrice !== undefined) return `Under ${formatINR(maxPrice)}`;
  return null;
}

export function BrowseScreen() {
  const { colors, spacing, typography } = useTheme();
  const params = useLocalSearchParams<{
    query?: string;
    category?: string;
    focus?: string;
  }>();
  const initialCategory = parseCategory(params.category);
  const [search, setSearch] = useState(
    typeof params.query === 'string' ? params.query : '',
  );
  const [filters, setFilters] = useState<ProductFilters>(() => ({
    ...DEFAULT_FILTERS,
    category: initialCategory,
  }));
  const [draftFilters, setDraftFilters] = useState<ProductFilters>(filters);
  const [sort, setSort] = useState<SortOption>('recent');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const appliedFilters = useMemo<ProductFilters>(
    () => ({ ...filters, query: debouncedSearch }),
    [debouncedSearch, filters],
  );
  const productsQuery = useProductSearchQuery(appliedFilters, sort);
  const refetch = productsQuery.refetch;

  const activeFilterCount =
    (filters.category ? 1 : 0) +
    filters.conditions.length +
    (filters.city ? 1 : 0) +
    (filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0);
  const hasSearch = search.trim().length > 0;
  const hasActiveView = activeFilterCount > 0 || hasSearch || sort !== 'recent';
  const sortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? 'Recently added';
  const count = productsQuery.data?.length ?? 0;

  const openFilters = useCallback(() => {
    setDraftFilters(filters);
    setFiltersOpen(true);
  }, [filters]);

  const applyFilters = useCallback(() => {
    setFilters({ ...draftFilters, query: '' });
    setFiltersOpen(false);
  }, [draftFilters]);

  const resetDraftFilters = useCallback(() => {
    setDraftFilters({ ...DEFAULT_FILTERS, query: '' });
  }, []);

  const clearAll = useCallback(() => {
    setSearch('');
    setFilters({ ...DEFAULT_FILTERS, query: '' });
    setSort('recent');
  }, []);

  const removeChip = useCallback((patch: Partial<ProductFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
  }, []);

  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const priceLabel = priceRangeLabel(filters.minPrice, filters.maxPrice);

  return (
    <>
      <Screen padded={false}>
        <AppHeader variant="back" title="Browse" onBack={goBack} />

        <View style={styles.content}>
          <View style={styles.searchRow}>
            <SearchBar
              value={search}
              onChangeText={setSearch}
              autoFocus={params.focus === '1'}
              style={styles.search}
            />
            <View>
              <IconButton
                appearance="surface"
                size={48}
                label={`Filters${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ''}`}
                onPress={openFilters}
                icon={
                  <SlidersHorizontal
                    size={20}
                    color={
                      activeFilterCount > 0 ? colors.primary : colors.textPrimary
                    }
                    strokeWidth={1.8}
                  />
                }
              />
              {activeFilterCount > 0 ? (
                <View
                  pointerEvents="none"
                  style={[styles.filterBadge, { backgroundColor: colors.primary }]}
                >
                  <Text
                    style={[
                      styles.filterBadgeText,
                      { color: colors.onPrimary },
                    ]}
                  >
                    {activeFilterCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <IconButton
              appearance="surface"
              size={48}
              label={`Sort, ${sortLabel}`}
              onPress={() => setSortOpen(true)}
              icon={
                <ArrowUpDown
                  size={20}
                  color={sort !== 'recent' ? colors.primary : colors.textPrimary}
                  strokeWidth={1.8}
                />
              }
            />
          </View>

          <View style={styles.resultsRow}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {productsQuery.isPending
                ? 'Searching…'
                : `${count} ${count === 1 ? 'listing' : 'listings'}`}
            </Text>
            {hasActiveView ? (
              <Pressable
                onPress={clearAll}
                accessibilityRole="button"
                accessibilityLabel="Clear all search and filters"
                hitSlop={8}
              >
                <Text style={[typography.captionStrong, { color: colors.primary }]}>
                  Clear all
                </Text>
              </Pressable>
            ) : (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {sortLabel}
              </Text>
            )}
          </View>

          {activeFilterCount > 0 || priceLabel ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={[styles.chips, { gap: spacing.xs }]}
            >
              {filters.category ? (
                <FilterChip
                  label={CATEGORIES.find((item) => item.id === filters.category)?.label ?? 'Category'}
                  selected
                  onRemove={() => removeChip({ category: undefined })}
                />
              ) : null}
              {filters.conditions.map((condition) => (
                <FilterChip
                  key={condition}
                  label={condition}
                  selected
                  onRemove={() =>
                    removeChip({
                      conditions: filters.conditions.filter(
                        (item) => item !== condition,
                      ),
                    })
                  }
                />
              ))}
              {filters.city ? (
                <FilterChip
                  label={filters.city}
                  selected
                  onRemove={() => removeChip({ city: undefined })}
                />
              ) : null}
              {priceLabel ? (
                <FilterChip
                  label={priceLabel}
                  selected
                  onRemove={() =>
                    removeChip({ minPrice: undefined, maxPrice: undefined })
                  }
                />
              ) : null}
            </ScrollView>
          ) : null}

          <ProductGrid
            products={productsQuery.data ?? []}
            loading={productsQuery.isPending}
            error={productsQuery.isError}
            onRetry={refresh}
            refreshing={productsQuery.isRefetching && !productsQuery.isPending}
            onRefresh={refresh}
            emptyTitle={hasActiveView ? 'No matching listings' : 'No listings yet'}
            emptyDescription={
              hasActiveView
                ? 'Try a different search or loosen your filters to see more.'
                : 'New items are added every day. Check back soon.'
            }
            emptyActionLabel={hasActiveView ? 'Clear filters' : undefined}
            onEmptyAction={hasActiveView ? clearAll : undefined}
            contentContainerStyle={{
              paddingTop: spacing.xs,
              paddingBottom: spacing.xxl,
            }}
          />
        </View>
      </Screen>

      <FilterBottomSheet
        visible={filtersOpen}
        filters={draftFilters}
        onChange={setDraftFilters}
        onClose={() => setFiltersOpen(false)}
        onApply={applyFilters}
        onReset={resetDraftFilters}
      />
      <SortSheet
        visible={sortOpen}
        value={sort}
        onChange={setSort}
        onClose={() => setSortOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  search: { flex: 1 },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { fontSize: 9, fontWeight: '700' },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  chipsScroll: { flexGrow: 0, maxHeight: 44 },
  chips: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    alignItems: 'center',
  },
});
