import { ChevronRight, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/common/Avatar';
import { useTheme } from '@/theme';
import type { Seller } from '@/types';
import { formatCount } from '@/utils/format';

type SellerCardProps = {
  seller: Seller;
  onPress?: () => void;
};

export function SellerCard({ seller, onPress }: SellerCardProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={
        onPress
          ? `View ${seller.name}'s profile, rated ${seller.rating} from ${seller.reviewCount} reviews`
          : `${seller.name}, rated ${seller.rating} from ${seller.reviewCount} reviews`
      }
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.card,
          padding: spacing.md,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <Avatar
        uri={seller.avatarUrl}
        name={seller.name}
        size={52}
        verified={seller.verified}
      />

      <View style={styles.content}>
        <Text
          numberOfLines={1}
          style={[typography.bodyStrong, { color: colors.textPrimary }]}
        >
          {seller.name}
        </Text>
        <View style={styles.ratingRow}>
          <Star size={13} color={colors.star} fill={colors.star} strokeWidth={0} />
          <Text style={[typography.captionStrong, { color: colors.textPrimary }]}>
            {seller.rating.toFixed(1)}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            ({formatCount(seller.reviewCount)} reviews)
          </Text>
        </View>
        <Text style={[typography.micro, { color: colors.textSecondary }]}>
          {seller.responseTime}
        </Text>
      </View>

      {onPress ? (
        <View style={styles.action}>
          <Text style={[typography.micro, { color: colors.primary }]}>
            View profile
          </Text>
          <ChevronRight size={16} color={colors.primary} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
  },
  content: { flex: 1, gap: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 1 },
});
