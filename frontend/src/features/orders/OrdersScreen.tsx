import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Check,
  MapPin,
  PackageCheck,
  Phone,
  ShoppingBag,
  ShoppingCart,
  UserCheck,
  X,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AppHeader,
  EmptyState,
  LoadingSkeleton,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SegmentedControl,
} from '@/components/common';
import {
  useAcceptOrderMutation,
  useCancelOrderMutation,
  useOrdersQuery,
  useRejectOrderMutation,
} from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import type { Order, OrderStatus } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import { formatINR, timeAgo } from '@/utils/format';

type OrdersTab = 'cart' | 'requests' | 'selling';

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending seller approval',
  accepted: 'Accepted • In Cart',
  rejected: 'Declined',
  cancelled: 'Cancelled',
};

export function OrdersScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const userId = useAuthStore((state) => state.user?.id);
  const ordersQuery = useOrdersQuery();
  const acceptOrder = useAcceptOrderMutation();
  const rejectOrder = useRejectOrderMutation();
  const cancelOrder = useCancelOrderMutation();
  const showToast = useToastStore((state) => state.show);
  const [activeTab, setActiveTab] = useState<OrdersTab>('cart');
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const { cartOrders, buyerRequests, sellerRequests } = useMemo(() => {
    const cart: Order[] = [];
    const buying: Order[] = [];
    const selling: Order[] = [];

    for (const order of orders) {
      if (order.buyer.id === userId) {
        if (order.status === 'accepted') {
          cart.push(order);
        } else {
          buying.push(order);
        }
      }
      if (order.seller.id === userId) {
        selling.push(order);
      }
    }

    return { cartOrders: cart, buyerRequests: buying, sellerRequests: selling };
  }, [orders, userId]);

  const cartTotal = useMemo(
    () => cartOrders.reduce((sum, item) => sum + item.price, 0),
    [cartOrders],
  );

  const pendingSellerCount = useMemo(
    () => sellerRequests.filter((order) => order.status === 'pending').length,
    [sellerRequests],
  );

  const handleAccept = useCallback(
    (orderId: string) => {
      setBusyId(orderId);
      acceptOrder.mutate(orderId, {
        onSuccess: () => {
          showToast({ message: 'Order accepted! Buyer has been notified.' });
        },
        onError: (error) => {
          showToast({ message: getErrorMessage(error) });
        },
        onSettled: () => setBusyId(null),
      });
    },
    [acceptOrder, showToast],
  );

  const handleReject = useCallback(
    (orderId: string) => {
      setBusyId(orderId);
      rejectOrder.mutate(
        { orderId },
        {
          onSuccess: () => {
            showToast({ message: 'Request declined.' });
          },
          onError: (error) => {
            showToast({ message: getErrorMessage(error) });
          },
          onSettled: () => setBusyId(null),
        },
      );
    },
    [rejectOrder, showToast],
  );

  const handleCancel = useCallback(
    (orderId: string) => {
      setBusyId(orderId);
      cancelOrder.mutate(orderId, {
        onSuccess: () => {
          showToast({ message: 'Buy request cancelled.' });
        },
        onError: (error) => {
          showToast({ message: getErrorMessage(error) });
        },
        onSettled: () => setBusyId(null),
      });
    },
    [cancelOrder, showToast],
  );

  const visibleOrders =
    activeTab === 'cart'
      ? cartOrders
      : activeTab === 'requests'
        ? buyerRequests
        : sellerRequests;

  const renderStatusPill = (status: OrderStatus) => {
    const palette =
      status === 'accepted'
        ? { bg: colors.successSoft, fg: colors.success }
        : status === 'pending'
          ? { bg: colors.primarySoft, fg: colors.primary }
          : { bg: colors.dangerSoft, fg: colors.danger };

    return (
      <View
        style={[
          styles.statusPill,
          { backgroundColor: palette.bg, borderRadius: radii.full },
        ]}
      >
        <Text style={[typography.micro, { color: palette.fg, fontWeight: '700' }]}>
          {STATUS_LABEL[status]}
        </Text>
      </View>
    );
  };

  const renderOrderCard = (order: Order) => {
    const isSellerView = activeTab === 'selling';
    const counterparty = isSellerView ? order.buyer : order.seller;
    const isBusy = busyId === order.id;
    const thumbnail = order.product.images[0];

    return (
      <View
        key={order.id}
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.card,
            padding: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={() =>
            router.push({ pathname: '/product/[id]', params: { id: order.product.id } })
          }
          style={styles.cardHeader}
        >
          {thumbnail ? (
            <Image
              source={{ uri: thumbnail }}
              style={[
                styles.thumb,
                { borderRadius: radii.input, backgroundColor: colors.surfaceMuted },
              ]}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                styles.thumb,
                styles.thumbFallback,
                { borderRadius: radii.input, backgroundColor: colors.surfaceMuted },
              ]}
            >
              <ShoppingBag size={22} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.cardMeta}>
            <Text
              numberOfLines={1}
              style={[typography.bodyStrong, { color: colors.textPrimary }]}
            >
              {order.product.title}
            </Text>
            <Text style={[typography.title, { color: colors.primary }]}>
              {formatINR(order.price)}
            </Text>
            <View style={styles.rowWrap}>
              {renderStatusPill(order.status)}
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {timeAgo(order.createdAt)}
              </Text>
            </View>
          </View>
        </Pressable>

        <View
          style={[
            styles.addressBox,
            {
              backgroundColor: colors.surfaceMuted,
              borderRadius: radii.input,
              padding: spacing.sm,
              gap: 4,
            },
          ]}
        >
          <View style={styles.inlineRow}>
            <UserCheck size={14} color={colors.textSecondary} />
            <Text style={[typography.captionStrong, { color: colors.textPrimary }]}>
              {isSellerView ? `Buyer: ${order.shippingAddress.fullName}` : `Seller: ${counterparty.name}`}
            </Text>
          </View>
          <View style={styles.inlineRow}>
            <Phone size={14} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {order.shippingAddress.phone}
            </Text>
          </View>
          <View style={styles.inlineRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text
              style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}
            >
              {[
                order.shippingAddress.addressLine1,
                order.shippingAddress.addressLine2,
                order.shippingAddress.city,
                order.shippingAddress.state,
                order.shippingAddress.postalCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
          {order.note ? (
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              Note: {order.note}
            </Text>
          ) : null}
          {order.rejectionReason ? (
            <Text style={[typography.caption, { color: colors.danger, marginTop: 2 }]}>
              Reason: {order.rejectionReason}
            </Text>
          ) : null}
        </View>

        {isSellerView && order.status === 'pending' ? (
          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <SecondaryButton
              label="Decline"
              onPress={() => handleReject(order.id)}
              disabled={isBusy}
              icon={<X size={16} color={colors.danger} />}
              style={styles.flex}
            />
            <PrimaryButton
              label="Accept order"
              onPress={() => handleAccept(order.id)}
              loading={isBusy}
              disabled={isBusy}
              icon={<Check size={16} color={colors.onPrimary} />}
              style={styles.flex}
            />
          </View>
        ) : null}

        {!isSellerView && order.status === 'pending' ? (
          <SecondaryButton
            label="Cancel request"
            onPress={() => handleCancel(order.id)}
            loading={isBusy}
            disabled={isBusy}
          />
        ) : null}
      </View>
    );
  };

  return (
    <Screen padded={false}>
      <AppHeader title="Orders & Cart" />

      <View
        style={{
          paddingHorizontal: layout.gutter,
          paddingBottom: spacing.sm,
          gap: spacing.sm,
        }}
      >
        <SegmentedControl<OrdersTab>
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { label: `Cart (${cartOrders.length})`, value: 'cart' },
            { label: `Requests (${buyerRequests.length})`, value: 'requests' },
            {
              label:
                pendingSellerCount > 0
                  ? `Selling (${pendingSellerCount})`
                  : `Selling (${sellerRequests.length})`,
              value: 'selling',
            },
          ]}
        />

        {activeTab === 'cart' && cartOrders.length > 0 ? (
          <View
            style={[
              styles.cartSummary,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
                borderRadius: radii.card,
                padding: spacing.md,
              },
            ]}
          >
            <View style={styles.inlineRow}>
              <PackageCheck size={18} color={colors.primary} />
              <Text style={[typography.bodyStrong, { color: colors.primary }]}>
                {cartOrders.length} accepted {cartOrders.length === 1 ? 'item' : 'items'} in your cart
              </Text>
            </View>
            <Text style={[typography.title, { color: colors.textPrimary }]}>
              Total: {formatINR(cartTotal)}
            </Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: layout.gutter,
          paddingBottom: spacing.xl,
          gap: spacing.md,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={ordersQuery.isRefetching && !ordersQuery.isPending}
            onRefresh={() => {
              void ordersQuery.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {ordersQuery.isPending ? (
          <View style={{ gap: spacing.md }}>
            <LoadingSkeleton variant="row" />
            <LoadingSkeleton variant="row" />
          </View>
        ) : visibleOrders.length === 0 ? (
          <EmptyState
            icon={activeTab === 'cart' ? ShoppingCart : ShoppingBag}
            title={
              activeTab === 'cart'
                ? 'Your cart is empty'
                : activeTab === 'requests'
                  ? 'No buy requests yet'
                  : 'No incoming seller requests'
            }
            description={
              activeTab === 'cart'
                ? 'When a seller accepts your buy request, the item appears here.'
                : activeTab === 'requests'
                  ? 'Tap Buy Now on any listing to send a purchase request with your delivery address.'
                  : 'Buy requests from customers for your listings will appear here.'
            }
            actionLabel="Browse listings"
            onAction={() => router.push('/listing')}
          />
        ) : (
          visibleOrders.map(renderOrderCard)
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  cardHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 72, height: 72 },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  cardMeta: { flex: 1, gap: 4 },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3 },
  addressBox: {},
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionsRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  cartSummary: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
});
