import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  CheckCircle2,
  Eye,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import {
  AppHeader,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Screen,
  SegmentedControl,
} from '@/components/common';
import { PriceText } from '@/components/product';
import { IMAGE_BLURHASH } from '@/constants/config';
import {
  useDeleteListingMutation,
  useMarkSoldMutation,
  useMyListingsQuery,
  useRelistMutation,
} from '@/hooks';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import type { ListingStatus, Product } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { formatCount, timeAgo } from '@/utils/format';

const THUMB_SIZE = 78;

const EMPTY_COPY: Record<
  ListingStatus,
  { title: string; description: string }
> = {
  active: {
    title: 'No active listings',
    description:
      'Put pre-loved tech, books, or furniture in front of buyers nearby.',
  },
  sold: {
    title: 'No sold items yet',
    description:
      'Once you mark an active listing as sold, it will appear here.',
  },
  inactive: {
    title: 'No inactive listings',
    description: 'Paused or expired listings you keep on hold show up here.',
  },
};

function keyExtractor(item: Product): string {
  return item.id;
}

type ListingRowProps = {
  item: Product;
  onEdit: (id: string) => void;
  onDelete: (item: Product) => void;
  onMarkSold: (id: string) => void;
  onRelist: (id: string) => void;
  busy: boolean;
};

function MyListingRow({
  item,
  onEdit,
  onDelete,
  onMarkSold,
  onRelist,
  busy,
}: ListingRowProps) {
  const { colors, radii, shadows, spacing, typography } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const cover = item.images[0];

  const statusTone =
    item.status === 'active'
      ? { bg: colors.successSoft, text: colors.success, label: 'Active' }
      : item.status === 'sold'
        ? { bg: colors.dangerSoft, text: colors.danger, label: 'Sold' }
        : { bg: colors.surfaceMuted, text: colors.textSecondary, label: 'Inactive' };

  return (
    <View
      style={[
        styles.card,
        shadows.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.card,
          padding: spacing.sm,
          gap: spacing.sm,
        },
      ]}
    >
      <Pressable
        onPress={() =>
          router.push({ pathname: '/product/[id]', params: { id: item.id } })
        }
        accessibilityRole="button"
        accessibilityLabel={`View ${item.title}`}
        style={({ pressed }) => [
          styles.rowTop,
          { gap: spacing.sm, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        {cover && !imageFailed ? (
          <Image
            source={{ uri: cover }}
            placeholder={{ blurhash: IMAGE_BLURHASH }}
            style={[
              styles.thumb,
              {
                borderRadius: radii.input,
                backgroundColor: colors.surfaceMuted,
              },
            ]}
            contentFit="cover"
            transition={180}
            recyclingKey={item.id}
            onError={() => setImageFailed(true)}
            accessibilityLabel={item.title}
          />
        ) : (
          <View
            style={[
              styles.thumb,
              styles.thumbFallback,
              {
                borderRadius: radii.input,
                backgroundColor: colors.surfaceMuted,
              },
            ]}
          >
            <Package size={24} color={colors.textMuted} strokeWidth={1.8} />
          </View>
        )}

        <View style={[styles.info, { gap: spacing.xxs }]}>
          <View style={[styles.titleRow, { gap: spacing.xs }]}>
            <Text
              numberOfLines={2}
              style={[
                typography.bodyStrong,
                styles.title,
                { color: colors.textPrimary },
              ]}
            >
              {item.title}
            </Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: statusTone.bg,
                  borderRadius: radii.full,
                },
              ]}
            >
              <Text style={[typography.micro, { color: statusTone.text }]}>
                {statusTone.label}
              </Text>
            </View>
          </View>

          <PriceText
            price={item.price}
            originalPrice={item.originalPrice}
            size="compact"
          />

          <View style={[styles.metaRow, { gap: spacing.xs }]}>
            <View style={styles.metaItem}>
              <Eye size={13} color={colors.textMuted} strokeWidth={1.8} />
              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                {formatCount(item.views)} views
              </Text>
            </View>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              · {timeAgo(item.postedAt)}
            </Text>
          </View>
        </View>
      </Pressable>

      <View
        style={[
          styles.actions,
          {
            borderTopColor: colors.border,
            paddingTop: spacing.xs,
            gap: spacing.xs,
          },
        ]}
      >
        {item.status === 'active' ? (
          <Pressable
            onPress={() => onMarkSold(item.id)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.title} as sold`}
            style={({ pressed }) => [
              styles.statusAction,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.input,
                opacity: busy ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <CheckCircle2 size={15} color={colors.primary} strokeWidth={2} />
            <Text style={[typography.captionStrong, { color: colors.primary }]}>
              Mark sold
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => onRelist(item.id)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`Relist ${item.title}`}
            style={({ pressed }) => [
              styles.statusAction,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.input,
                opacity: busy ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <RotateCcw size={15} color={colors.primary} strokeWidth={2} />
            <Text style={[typography.captionStrong, { color: colors.primary }]}>
              Relist
            </Text>
          </Pressable>
        )}

        <View style={styles.iconActions}>
          <IconButton
            appearance="surface"
            size={44}
            label={`Edit ${item.title}`}
            disabled={busy}
            onPress={() => onEdit(item.id)}
            icon={<Pencil size={17} color={colors.textPrimary} strokeWidth={1.9} />}
          />
          <IconButton
            appearance="surface"
            size={44}
            label={`Delete ${item.title}`}
            disabled={busy}
            onPress={() => onDelete(item)}
            icon={<Trash2 size={17} color={colors.danger} strokeWidth={1.9} />}
          />
        </View>
      </View>
    </View>
  );
}

export function MyListingsScreen() {
  const { colors, layout, spacing } = useTheme();
  const listingsQuery = useMyListingsQuery();
  const listings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);
  const showToast = useToastStore((state) => state.show);
  const deleteMutation = useDeleteListingMutation();
  const markSoldMutation = useMarkSoldMutation();
  const relistMutation = useRelistMutation();

  const [tab, setTab] = useState<ListingStatus>('active');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const myListings = listings;

  const counts = useMemo(
    () => ({
      active: myListings.filter((item) => item.status === 'active').length,
      sold: myListings.filter((item) => item.status === 'sold').length,
      inactive: myListings.filter((item) => item.status === 'inactive').length,
    }),
    [myListings],
  );

  const filtered = useMemo(
    () => myListings.filter((item) => item.status === tab),
    [myListings, tab],
  );

  const segments = useMemo(
    () => [
      { label: `Active (${counts.active})`, value: 'active' as const },
      { label: `Sold (${counts.sold})`, value: 'sold' as const },
      { label: `Inactive (${counts.inactive})`, value: 'inactive' as const },
    ],
    [counts.active, counts.inactive, counts.sold],
  );

  const busy =
    deleteMutation.isPending ||
    markSoldMutation.isPending ||
    relistMutation.isPending;

  const handleEdit = useCallback((id: string) => {
    router.push({ pathname: '/listing/new', params: { editId: id } });
  }, []);

  const handleMarkSold = useCallback(
    (id: string) => {
      markSoldMutation.mutate(id, {
        onSuccess: () => showToast({ message: 'Listing marked as sold' }),
        onError: (error) => showToast({ message: getErrorMessage(error) }),
      });
    },
    [markSoldMutation, showToast],
  );

  const handleRelist = useCallback(
    (id: string) => {
      relistMutation.mutate(id, {
        onSuccess: () => showToast({ message: 'Listing is active again' }),
        onError: (error) => showToast({ message: getErrorMessage(error) }),
      });
    },
    [relistMutation, showToast],
  );

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    deleteMutation.mutate(target.id, {
      onSuccess: () =>
        showToast({ message: `Deleted "${target.title}"` }),
      onError: (error) => showToast({ message: getErrorMessage(error) }),
    });
  }, [deleteMutation, deleteTarget, showToast]);

  const renderItem = useCallback<ListRenderItem<Product>>(
    ({ item }) => (
      <MyListingRow
        item={item}
        onEdit={handleEdit}
        onDelete={setDeleteTarget}
        onMarkSold={handleMarkSold}
        onRelist={handleRelist}
        busy={busy}
      />
    ),
    [busy, handleEdit, handleMarkSold, handleRelist],
  );

  const emptyCopy = EMPTY_COPY[tab];

  return (
    <>
      <Screen padded={false} edges={['top', 'left', 'right', 'bottom']}>
        <AppHeader
          variant="back"
          title="My Listings"
          subtitle={`${myListings.length} total`}
          right={
            <IconButton
              appearance="primary"
              size={44}
              label="Create new listing"
              onPress={() => router.push('/listing/new')}
              icon={<Plus size={20} color={colors.onPrimary} strokeWidth={2.2} />}
            />
          }
        />

        <View
          style={{
            paddingHorizontal: layout.gutter,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xs,
          }}
        >
          <SegmentedControl
            options={segments}
            value={tab}
            onChange={setTab}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={
            <EmptyState
              icon={Package}
              title={emptyCopy.title}
              description={emptyCopy.description}
              actionLabel="Sell an item"
              onAction={() => router.push('/listing/new')}
            />
          }
          contentContainerStyle={[
            {
              paddingHorizontal: layout.gutter,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xl,
            },
            filtered.length === 0 ? styles.emptyContent : null,
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          style={styles.list}
        />
      </Screen>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete listing?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from ReSell? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  emptyContent: { flexGrow: 1, justifyContent: 'center' },
  card: { borderWidth: StyleSheet.hairlineWidth },
  rowTop: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  title: { flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statusAction: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
