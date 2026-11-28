import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, ImageOff, MapPin } from 'lucide-react-native';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { ConditionBadge } from '@/components/product/ConditionBadge';
import { PriceText } from '@/components/product/PriceText';
import { IMAGE_BLURHASH } from '@/constants/config';
import { favoritesService } from '@/services/favoritesService';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useTheme, type ThemeColors } from '@/theme';
import type { ListingStatus, Product } from '@/types';
import { formatINR, timeAgo } from '@/utils/format';

type ProductCardProps = {
  product: Product;
  width?: number;
  onPress?: (product: Product) => void;
  showStatus?: boolean;
};

function getStatusTone(status: ListingStatus, colors: ThemeColors) {
  switch (status) {
    case 'sold':
      return {
        label: 'Sold',
        background: colors.dangerSoft,
        foreground: colors.danger,
      };
    case 'inactive':
      return {
        label: 'Inactive',
        background: colors.surfaceMuted,
        foreground: colors.textSecondary,
      };
    case 'active':
    default:
      return {
        label: 'Available',
        background: colors.successSoft,
        foreground: colors.success,
      };
  }
}

function ProductCardComponent({
  product,
  width,
  onPress,
  showStatus = false,
}: ProductCardProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const isFavorite = useFavoritesStore((state) => state.ids.includes(product.id));
  const toggleFavorite = favoritesService.toggle;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageFailed = failedImage === product.images[0];
  const scale = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const status = showStatus ? getStatusTone(product.status, colors) : null;

  useEffect(() => {
    if (!isFavorite || reducedMotion) return;
    scale.value = withSequence(
      withSpring(1.24, { damping: 9, stiffness: 260 }),
      withSpring(1, { damping: 12, stiffness: 220 }),
    );
  }, [isFavorite, reducedMotion, scale]);

  const animatedHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const openProduct = useCallback(() => {
    if (onPress) {
      onPress(product);
      return;
    }
    router.push({ pathname: '/product/[id]', params: { id: product.id } });
  }, [onPress, product]);

  const handleFavorite = useCallback(
    (event: GestureResponderEvent) => {
      event.stopPropagation();
      toggleFavorite(product.id);
    },
    [product.id, toggleFavorite],
  );

  return (
    <Pressable
      onPress={openProduct}
      accessibilityRole="button"
      accessibilityLabel={`${product.title}, ${formatINR(product.price)}, ${product.condition}, ${product.location.city}${status ? `, ${status.label}` : ''}`}
      style={({ pressed }) => [
        styles.card,
        {
          width: width ?? '100%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.card,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.imageWrap,
          { backgroundColor: colors.surfaceMuted, borderTopLeftRadius: radii.card, borderTopRightRadius: radii.card },
        ]}
      >
        {imageFailed ? (
          <View style={styles.imageFallback}>
            <ImageOff size={24} color={colors.textMuted} strokeWidth={1.8} />
          </View>
        ) : (
          <Image
            source={{ uri: product.images[0] }}
            placeholder={{ blurhash: IMAGE_BLURHASH }}
            style={styles.image}
            contentFit="cover"
            transition={180}
            recyclingKey={product.id}
            cachePolicy="memory-disk"
            onError={() => setFailedImage(product.images[0])}
            accessibilityLabel={`${product.title} photo`}
          />
        )}

        <View style={styles.condition}>
          <ConditionBadge condition={product.condition} />
        </View>

        <Animated.View style={[styles.heart, animatedHeartStyle]}>
          <Pressable
            onPress={handleFavorite}
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite ? `Remove ${product.title} from favorites` : `Save ${product.title} to favorites`
            }
            accessibilityState={{ selected: isFavorite }}
            hitSlop={2}
            style={({ pressed }) => [
              styles.heartButton,
              {
                backgroundColor: colors.overlay,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Heart
              size={19}
              color={isFavorite ? colors.danger : colors.onImage}
              fill={isFavorite ? colors.danger : 'transparent'}
              strokeWidth={2}
            />
          </Pressable>
        </Animated.View>

        {status ? (
          <View
            style={[
              styles.status,
              {
                backgroundColor: status.background,
                borderRadius: radii.full,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                typography.micro,
                styles.statusLabel,
                { color: status.foreground },
              ]}
            >
              {status.label}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.content, { padding: spacing.sm, gap: 5 }]}>
        <Text
          numberOfLines={2}
          style={[typography.bodyStrong, styles.title, { color: colors.textPrimary }]}
        >
          {product.title}
        </Text>
        <PriceText price={product.price} originalPrice={product.originalPrice} />
        <View style={styles.meta}>
          <MapPin size={12} color={colors.textMuted} strokeWidth={1.8} />
          <Text
            numberOfLines={1}
            style={[typography.micro, styles.metaText, { color: colors.textMuted }]}
          >
            {product.location.city}
          </Text>
          <View
            style={[styles.dot, { backgroundColor: colors.borderStrong }]}
          />
          <Text
            numberOfLines={1}
            style={[typography.micro, styles.metaText, { color: colors.textMuted }]}
          >
            {timeAgo(product.postedAt)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export const ProductCard = memo(ProductCardComponent);

const styles = StyleSheet.create({
  card: { borderWidth: 1, overflow: 'hidden' },
  imageWrap: { width: '100%', aspectRatio: 1.04 },
  image: { width: '100%', height: '100%' },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  condition: { position: 'absolute', top: 10, left: 10 },
  heart: { position: 'absolute', top: 8, right: 8 },
  status: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    minHeight: 22,
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusLabel: { fontWeight: '700' },
  heartButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingBottom: 12 },
  title: { fontSize: 15, lineHeight: 20, minHeight: 40 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { flexShrink: 1 },
  dot: { width: 2, height: 2, borderRadius: 1, marginHorizontal: 1 },
});
