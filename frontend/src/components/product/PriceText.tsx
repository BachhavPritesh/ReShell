import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';
import { discountPercent, formatINR } from '@/utils/format';

type PriceSize = 'compact' | 'card' | 'large';

type PriceTextProps = {
  price: number;
  originalPrice?: number;
  size?: PriceSize;
  showDiscount?: boolean;
};

export function PriceText({
  price,
  originalPrice,
  size = 'card',
  showDiscount = true,
}: PriceTextProps) {
  const { colors, radii, typography } = useTheme();
  const discount = discountPercent(price, originalPrice);
  const priceStyle =
    size === 'large'
      ? typography.priceLarge
      : size === 'compact'
        ? typography.bodyStrong
        : typography.price;

  return (
    <View style={styles.root}>
      <Text
        accessibilityLabel={`Price ${formatINR(price)}`}
        style={[priceStyle, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {formatINR(price)}
      </Text>
      {originalPrice && originalPrice > price ? (
        <Text
          accessibilityLabel={`Original price ${formatINR(originalPrice)}`}
          style={[
            typography.caption,
            styles.original,
            { color: colors.textMuted },
          ]}
          numberOfLines={1}
        >
          {formatINR(originalPrice)}
        </Text>
      ) : null}
      {showDiscount && discount ? (
        <View
          style={[
            styles.discount,
            {
              backgroundColor: colors.successSoft,
              borderRadius: radii.full,
            },
          ]}
        >
          <Text
            style={[typography.micro, styles.discountText, { color: colors.success }]}
          >
            {discount}% off
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  original: { textDecorationLine: 'line-through' },
  discount: { paddingHorizontal: 6, paddingVertical: 1 },
  discountText: { fontWeight: '700' },
});
