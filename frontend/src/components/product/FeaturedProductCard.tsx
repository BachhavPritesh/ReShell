import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, ImageOff, MapPin } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';

import { ConditionBadge } from '@/components/product/ConditionBadge';
import { IMAGE_BLURHASH } from '@/constants/config';
import { favoritesService } from '@/services/favoritesService';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useTheme } from '@/theme';
import type { Product } from '@/types';
import { formatINR, timeAgo } from '@/utils/format';

type FeaturedProductCardProps = {
  product: Product;
  width?: number;
  onPress?: (product: Product) => void;
};

export function FeaturedProductCard({
  product,
  width = 280,
  onPress,
}: FeaturedProductCardProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const isFavorite = useFavoritesStore((state) => state.ids.includes(product.id));
  const toggleFavorite = favoritesService.toggle;
  const [imageFailed, setImageFailed] = useState(false);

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
      accessibilityLabel={`Featured: ${product.title}, ${formatINR(product.price)}`}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          backgroundColor: colors.surfaceMuted,
          borderRadius: radii.hero,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {imageFailed ? (
        <View style={styles.fallback}>
          <ImageOff size={28} color={colors.textMuted} strokeWidth={1.8} />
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
          onError={() => setImageFailed(true)}
          accessibilityLabel={`${product.title} photo`}
        />
      )}

      <View style={styles.condition}>
        <ConditionBadge condition={product.condition} />
      </View>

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

      <View
        style={[
          styles.info,
          { backgroundColor: colors.imageOverlay, padding: spacing.sm + 2 },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[typography.bodyStrong, { color: colors.onImage }]}
        >
          {product.title}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[typography.price, { color: colors.onImage }]}>
            {formatINR(product.price)}
          </Text>
          {product.originalPrice && product.originalPrice > product.price ? (
            <Text
              style={[
                typography.caption,
                styles.originalPrice,
                { color: colors.onImage },
              ]}
            >
              {formatINR(product.originalPrice)}
            </Text>
          ) : null}
        </View>
        <View style={styles.meta}>
          <MapPin size={11} color={colors.onImage} strokeWidth={1.8} />
          <Text
            numberOfLines={1}
            style={[typography.micro, { color: colors.onImage }]}
          >
            {product.location.city}
          </Text>
          <Text style={[typography.micro, styles.metaDivider, { color: colors.onImage }]}>
            ·
          </Text>
          <Text style={[typography.micro, { color: colors.onImage }]}>
            {timeAgo(product.postedAt)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { height: 200, overflow: 'hidden' },
  image: { ...StyleSheet.absoluteFill },
  fallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  condition: { position: 'absolute', top: 12, left: 12 },
  heartButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 3,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  originalPrice: { textDecorationLine: 'line-through', opacity: 0.65 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaDivider: { opacity: 0.6 },
});
