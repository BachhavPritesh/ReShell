import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Eye,
  Flag,
  Heart,
  MapPin,
  PackageX,
  Pencil,
  Share2,
  ShoppingBag,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppHeader,
  CustomInput,
  EmptyState,
  IconButton,
  LoadingSkeleton,
  PrimaryButton,
  Screen,
  SectionHeader,
} from '@/components/common';
import {
  ConditionBadge,
  ImageCarousel,
  PriceText,
  ProductCard,
  SellerCard,
} from '@/components/product';
import { BottomSheet, SellerSheet } from '@/components/sheets';
import { CURRENT_USER_ID } from '@/constants/config';
import {
  useCreateOrderMutation,
  useIncrementViewsMutation,
  useOrdersQuery,
  useProductQuery,
  useProductsQuery,
  useSellerQuery,
} from '@/hooks';
import { reportService, type ReportReason } from '@/services';
import { favoritesService } from '@/services/favoritesService';
import { useAuthStore } from '@/store/authStore';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getErrorMessage } from '@/utils/errors';
import { formatCount, timeAgo } from '@/utils/format';
import { shareProduct } from '@/utils/share';

const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam or duplicate' },
  { value: 'fraud', label: 'Scam or fraud' },
  { value: 'counterfeit', label: 'Counterfeit item' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Other' },
];

type ProductDetailsScreenProps = {
  id?: string;
};

export function ProductDetailsScreen({ id }: ProductDetailsScreenProps) {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const productQuery = useProductQuery(id);
  const product = productQuery.data;
  const productsQuery = useProductsQuery();
  const sellerQuery = useSellerQuery(product?.sellerId);
  const isFavorite = useFavoritesStore((state) =>
    id ? state.ids.includes(id) : false,
  );
  const toggleFavorite = favoritesService.toggle;
  const createOrder = useCreateOrderMutation();
  const ordersQuery = useOrdersQuery('buyer');
  const existingOrder = useMemo(
    () =>
      ordersQuery.data?.find(
        (order) =>
          order.product.id === product?.id &&
          (order.status === 'pending' || order.status === 'accepted'),
      ),
    [ordersQuery.data, product?.id],
  );
  const incrementViews = useIncrementViewsMutation();
  const showToast = useToastStore((state) => state.show);
  const [sellerOpen, setSellerOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [shipCity, setShipCity] = useState(user?.city ?? '');
  const [shipState, setShipState] = useState(user?.state ?? '');
  const [postalCode, setPostalCode] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const trackedProductId = useRef<string | null>(null);

  const isOwn =
    product?.sellerId === CURRENT_USER_ID ||
    (Boolean(userId) && product?.sellerId === userId);

  useEffect(() => {
    if (!product || isOwn) return;
    if (trackedProductId.current === product.id) return;
    trackedProductId.current = product.id;
    incrementViews.mutate(product.id);
  }, [incrementViews, isOwn, product]);

  const similarProducts = useMemo(() => {
    if (!product) return [];
    return (productsQuery.data ?? [])
      .filter(
        (item) =>
          item.id !== product.id &&
          item.status === 'active' &&
          item.category === product.category,
      )
      .sort((a, b) => b.views - a.views)
      .slice(0, 6);
  }, [product, productsQuery.data]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const handleFavorite = useCallback(() => {
    if (id) toggleFavorite(id);
  }, [id, toggleFavorite]);

  const handleOpenBuy = useCallback(() => {
    if (!product || product.status !== 'active') return;
    if (!fullName && user?.name) setFullName(user.name);
    if (!phone && user?.phone) setPhone(user.phone);
    if (!shipCity && user?.city) setShipCity(user.city);
    if (!shipState && user?.state) setShipState(user.state);
    setBuyOpen(true);
  }, [fullName, phone, product, shipCity, shipState, user]);

  const handleSubmitOrder = useCallback(() => {
    if (!product) return;
    if (
      fullName.trim().length < 2 ||
      phone.trim().length < 6 ||
      addressLine1.trim().length < 4 ||
      shipCity.trim().length < 2 ||
      shipState.trim().length < 2 ||
      postalCode.trim().length < 3
    ) {
      showToast({ message: 'Please fill in all required delivery address fields.' });
      return;
    }

    createOrder.mutate(
      {
        productId: product.id,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          city: shipCity.trim(),
          state: shipState.trim(),
          postalCode: postalCode.trim(),
        },
        note: orderNote.trim() || undefined,
      },
      {
        onSuccess: () => {
          setBuyOpen(false);
          setOrderNote('');
          showToast({ message: 'Buy request sent to seller!' });
          router.push('/(tabs)/orders');
        },
        onError: (error) => {
          showToast({ message: getErrorMessage(error) });
        },
      },
    );
  }, [
    addressLine1,
    addressLine2,
    createOrder,
    fullName,
    orderNote,
    phone,
    postalCode,
    product,
    shipCity,
    shipState,
    showToast,
  ]);

  const handleShare = useCallback(async () => {
    if (!product) return;
    try {
      const result = await shareProduct(product);
      if (result === 'copied') {
        showToast({ message: 'Link copied to clipboard' });
      } else if (result === 'failed') {
        showToast({ message: 'Could not share this listing' });
      }
    } catch {
      showToast({ message: 'Could not share this listing' });
    }
  }, [product, showToast]);

  const handleEdit = useCallback(() => {
    if (!product) return;
    router.push({
      pathname: '/listing/new',
      params: { editId: product.id },
    });
  }, [product]);

  const handleSubmitReport = useCallback(async () => {
    if (!product || reporting) return;
    setReporting(true);
    try {
      await reportService.create({
        targetType: 'product',
        targetId: product.id,
        reason: reportReason,
        description: reportDetails.trim() || undefined,
      });
      setReportOpen(false);
      setReportDetails('');
      setReportReason('spam');
      showToast({ message: 'Report submitted. Thanks for keeping ReSell safe.' });
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setReporting(false);
    }
  }, [product, reportDetails, reportReason, reporting, showToast]);

  if (!id) {
    return (
      <Screen>
        <AppHeader variant="back" onBack={goBack} title="Listing" />
        <EmptyState
          icon={PackageX}
          title="Listing unavailable"
          description="This listing may have been removed or the link is incomplete."
          actionLabel="Browse listings"
          onAction={() => router.replace('/listing')}
        />
      </Screen>
    );
  }

  if (productQuery.isPending) {
    return (
      <Screen>
        <AppHeader variant="back" onBack={goBack} title="Listing" />
        <LoadingSkeleton variant="detail" />
      </Screen>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <Screen>
        <AppHeader variant="back" onBack={goBack} title="Listing" />
        <EmptyState
          icon={PackageX}
          title="Listing unavailable"
          description={getErrorMessage(productQuery.error)}
          actionLabel="Browse listings"
          onAction={() => router.replace('/listing')}
        />
      </Screen>
    );
  }

  const isAvailable = product.status === 'active';
  const seller = sellerQuery.data;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.content,
            { maxWidth: layout.maxContentWidth },
          ]}
        >
          <ImageCarousel images={product.images} />

          <View style={[styles.body, { padding: layout.gutter, gap: spacing.md }]}>
            <View style={{ gap: spacing.xs }}>
              <Text
                style={[typography.h1, { color: colors.textPrimary }]}
              >
                {product.title}
              </Text>
              <PriceText
                price={product.price}
                originalPrice={product.originalPrice}
                size="large"
              />
              <View style={styles.badgeRow}>
                <ConditionBadge condition={product.condition} />
                {!isAvailable ? (
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderRadius: radii.full,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        styles.statusBadgeText,
                        { color: colors.danger },
                      ]}
                    >
                      {product.status === 'sold' ? 'Sold' : 'Inactive'}
                    </Text>
                  </View>
                ) : null}
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Posted {timeAgo(product.postedAt)}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={14} color={colors.textMuted} strokeWidth={1.8} />
                <Text
                  style={[
                    typography.caption,
                    styles.metaText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {product.location.city}, {product.location.state}
                </Text>
                <View
                  style={[styles.metaDot, { backgroundColor: colors.borderStrong }]}
                />
                <Eye size={14} color={colors.textMuted} strokeWidth={1.8} />
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {formatCount(product.views)} views
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.divider,
                { backgroundColor: colors.border },
              ]}
            />

            <View style={{ gap: spacing.xs }}>
              <Text style={[typography.title, { color: colors.textPrimary }]}>
                Description
              </Text>
              <Text
                style={[typography.body, { color: colors.textSecondary }]}
              >
                {product.description}
              </Text>
            </View>

            {product.specs.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.title, { color: colors.textPrimary }]}>
                  Details
                </Text>
                <View
                  style={[
                    styles.specsCard,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radii.card,
                      padding: spacing.md,
                    },
                  ]}
                >
                  {product.specs.map((spec, index) => (
                    <View
                      key={`${spec.label}-${index}`}
                      style={[
                        styles.specRow,
                        index > 0
                          ? {
                              borderTopColor: colors.border,
                              borderTopWidth: StyleSheet.hairlineWidth,
                            }
                          : null,
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          styles.specLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {spec.label}
                      </Text>
                      <Text
                        style={[
                          typography.captionStrong,
                          styles.specValue,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {spec.value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              <Text style={[typography.title, { color: colors.textPrimary }]}>
                Seller
              </Text>
              {seller ? (
                <SellerCard
                  seller={seller}
                  onPress={isOwn ? undefined : () => setSellerOpen(true)}
                />
              ) : (
                <LoadingSkeleton variant="row" />
              )}
            </View>

            {similarProducts.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <SectionHeader
                  title="Similar listings"
                  actionLabel="See all"
                  onAction={() =>
                    router.push({
                      pathname: '/listing',
                      params: { category: product.category },
                    })
                  }
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginHorizontal: -layout.gutter }}
                  contentContainerStyle={{
                    paddingHorizontal: layout.gutter,
                    gap: spacing.sm,
                  }}
                >
                  {similarProducts.map((item) => (
                    <ProductCard key={item.id} product={item} width={168} />
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <AppHeader
        variant="overlay"
        onBack={goBack}
        right={
          <View style={styles.headerActions}>
            {!isOwn ? (
              <IconButton
                appearance="overlay"
                label="Report listing"
                onPress={() => setReportOpen(true)}
                icon={
                  <Flag size={20} color={colors.onImage} strokeWidth={2} />
                }
              />
            ) : null}
            <IconButton
              appearance="overlay"
              label="Share listing"
              onPress={() => {
                void handleShare();
              }}
              icon={
                <Share2 size={20} color={colors.onImage} strokeWidth={2} />
              }
            />
          </View>
        }
      />

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, spacing.sm),
          },
        ]}
      >
        <View
          style={[
            styles.bottomBarInner,
            {
              maxWidth: layout.maxContentWidth,
              paddingHorizontal: layout.gutter,
              gap: spacing.sm,
            },
          ]}
        >
          {!isOwn ? (
            <IconButton
              appearance="surface"
              size={52}
              label={
                isFavorite
                  ? 'Remove from favorites'
                  : 'Save to favorites'
              }
              onPress={handleFavorite}
              icon={
                <Heart
                  size={22}
                  color={isFavorite ? colors.danger : colors.textPrimary}
                  fill={isFavorite ? colors.danger : 'transparent'}
                  strokeWidth={2}
                />
              }
            />
          ) : null}

          {isOwn ? (
            <PrimaryButton
              label="Edit listing"
              onPress={handleEdit}
              icon={<Pencil size={18} color={colors.onPrimary} strokeWidth={2} />}
              style={styles.actionButton}
            />
          ) : existingOrder ? (
            <PrimaryButton
              label={
                existingOrder.status === 'accepted'
                  ? 'In Your Cart • View Orders'
                  : 'Buy Request Sent • View'
              }
              onPress={() => router.push('/(tabs)/orders')}
              icon={
                <ShoppingBag
                  size={18}
                  color={colors.onPrimary}
                  strokeWidth={2}
                />
              }
              style={styles.actionButton}
            />
          ) : (
            <PrimaryButton
              label={
                isAvailable
                  ? 'Buy Now'
                  : product.status === 'sold'
                    ? 'Item sold'
                    : 'Listing inactive'
              }
              onPress={handleOpenBuy}
              disabled={!isAvailable}
              loading={createOrder.isPending}
              icon={
                <ShoppingBag
                  size={18}
                  color={colors.onPrimary}
                  strokeWidth={2}
                />
              }
              style={styles.actionButton}
            />
          )}
        </View>
      </View>

      {seller ? (
        <SellerSheet
          seller={seller}
          visible={sellerOpen}
          onClose={() => setSellerOpen(false)}
        />
      ) : null}

      <BottomSheet
        visible={buyOpen}
        onClose={() => setBuyOpen(false)}
        title="Delivery details"
        subtitle="Enter your address to send a buy request to the seller"
        scrollable
        contentContainerStyle={{ paddingBottom: spacing.md }}
        footer={
          <PrimaryButton
            label="Send buy request"
            onPress={handleSubmitOrder}
            loading={createOrder.isPending}
            disabled={createOrder.isPending}
            fullWidth
          />
        }
      >
        <View style={{ gap: spacing.sm }}>
          <CustomInput
            label="Full name"
            placeholder="Your full name"
            value={fullName}
            onChangeText={setFullName}
          />
          <CustomInput
            label="Phone number"
            placeholder="+91 98765 43210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <CustomInput
            label="Address line 1"
            placeholder="House/Flat no., Street, Area"
            value={addressLine1}
            onChangeText={setAddressLine1}
          />
          <CustomInput
            label="Address line 2 (optional)"
            placeholder="Landmark, Apartment"
            value={addressLine2}
            onChangeText={setAddressLine2}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <CustomInput
                label="City"
                placeholder="City"
                value={shipCity}
                onChangeText={setShipCity}
              />
            </View>
            <View style={{ flex: 1 }}>
              <CustomInput
                label="State"
                placeholder="State"
                value={shipState}
                onChangeText={setShipState}
              />
            </View>
          </View>
          <CustomInput
            label="Postal code"
            placeholder="400050"
            value={postalCode}
            onChangeText={setPostalCode}
            keyboardType="number-pad"
          />
          <CustomInput
            label="Note to seller (optional)"
            placeholder="Preferred delivery time or instructions..."
            value={orderNote}
            onChangeText={setOrderNote}
            multiline
            numberOfLines={2}
            maxLength={500}
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report listing"
        subtitle="Tell us what's wrong with this listing"
      >
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            {REPORT_REASONS.map((option) => {
              const selected = reportReason === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setReportReason(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={[
                    styles.reasonRow,
                    {
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderRadius: radii.input,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.body,
                      { color: selected ? colors.primary : colors.textPrimary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <CustomInput
            label="Additional details (optional)"
            placeholder="Share any context that helps our team review..."
            value={reportDetails}
            onChangeText={setReportDetails}
            multiline
            numberOfLines={3}
            maxLength={500}
          />

          <PrimaryButton
            label="Submit report"
            onPress={() => {
              void handleSubmitReport();
            }}
            loading={reporting}
            disabled={reporting}
            fullWidth
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reasonRow: { borderWidth: 1 },
  content: { width: '100%', alignSelf: 'center' },
  body: {},
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3 },
  statusBadgeText: { fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  metaText: { flexShrink: 1 },
  metaDot: { width: 2, height: 2, borderRadius: 1, marginHorizontal: 4 },
  divider: { height: StyleSheet.hairlineWidth },
  specsCard: { borderWidth: 1 },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 10,
  },
  specLabel: { flexShrink: 1 },
  specValue: {
    flex: 1,
    textAlign: 'right',
  },
  bottomBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  bottomBarInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: { flex: 1 },
});
