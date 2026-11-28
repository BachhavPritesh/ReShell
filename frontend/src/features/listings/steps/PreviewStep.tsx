import { Upload } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ProductCard } from '@/components/product/ProductCard';
import { CATEGORY_LABELS } from '@/constants/categories';
import { useTheme } from '@/theme';
import type { Product } from '@/types';
import { discountPercent, formatINR } from '@/utils/format';

type PreviewStepProps = {
  product: Product | null;
  onPublish: () => void;
  publishing: boolean;
  publishError: string | null;
  isEdit: boolean;
};

type SummaryRowProps = {
  label: string;
  value: string;
  first?: boolean;
};

function SummaryRow({ label, value, first = false }: SummaryRowProps) {
  const { colors, typography } = useTheme();

  return (
    <View
      style={[
        styles.summaryRow,
        {
          borderTopColor: colors.border,
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        numberOfLines={2}
        style={[
          typography.captionStrong,
          styles.summaryValue,
          { color: colors.textPrimary },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export function PreviewStep({
  product,
  onPublish,
  publishing,
  publishError,
  isEdit,
}: PreviewStepProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const discount = product
    ? discountPercent(product.price, product.originalPrice)
    : null;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: 2 }}>
        <Text style={[typography.h2, { color: colors.textPrimary }]}>
          Preview
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          This is how buyers will see your listing.
        </Text>
      </View>

      {product ? (
        <>
          <View pointerEvents="none" style={styles.cardWrap}>
            <ProductCard product={product} width={240} />
          </View>

          <View
            style={[
              styles.summary,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radii.card,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <SummaryRow
              label="Category"
              value={CATEGORY_LABELS[product.category]}
              first
            />
            <SummaryRow label="Brand" value={product.brand} />
            <SummaryRow label="Condition" value={product.condition} />
            <SummaryRow
              label="Location"
              value={`${product.location.city}, ${product.location.state}`}
            />
            <SummaryRow
              label="Photos"
              value={`${product.images.length} ${
                product.images.length === 1 ? 'photo' : 'photos'
              }`}
            />
            <SummaryRow label="Selling price" value={formatINR(product.price)} />
            {product.originalPrice ? (
              <SummaryRow
                label="Original price"
                value={formatINR(product.originalPrice)}
              />
            ) : null}
            {discount !== null ? (
              <SummaryRow label="Discount" value={`${discount}% off`} />
            ) : null}
          </View>
        </>
      ) : (
        <View
          style={[
            styles.incomplete,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radii.card,
              padding: spacing.lg,
            },
          ]}
        >
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center' },
            ]}
          >
            Complete the previous steps to preview your listing.
          </Text>
        </View>
      )}

      {publishError ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {publishError}
        </Text>
      ) : null}

      <PrimaryButton
        label={isEdit ? 'Save changes' : 'Publish listing'}
        onPress={onPublish}
        loading={publishing}
        disabled={!product || publishing}
        icon={<Upload size={18} color={colors.onPrimary} strokeWidth={2} />}
        testID="publish-listing"
      />

      <Text
        style={[
          typography.micro,
          { color: colors.textMuted, textAlign: 'center' },
        ]}
      >
        You can edit or mark this listing as sold later from My Listings.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrap: { alignSelf: 'center' },
  summary: { borderWidth: 1 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 10,
  },
  summaryValue: { flex: 1, textAlign: 'right' },
  incomplete: { borderWidth: 1 },
});
