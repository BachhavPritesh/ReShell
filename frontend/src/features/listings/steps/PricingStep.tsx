import { Controller, useFormContext } from 'react-hook-form';
import { Text, View } from 'react-native';

import { CustomInput } from '@/components/common/CustomInput';
import { PriceText } from '@/components/product/PriceText';
import type {
  ListingFormInput,
  ListingFormOutput,
} from '@/features/listings/listingSchemas';
import { useTheme } from '@/theme';
import { discountPercent, formatINR } from '@/utils/format';

const MAX_PRICE_DIGITS = 7;

function toDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, MAX_PRICE_DIGITS);
}

function toNumber(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function PricingStep() {
  const { colors, radii, spacing, typography } = useTheme();
  const { control, watch } =
    useFormContext<ListingFormInput, unknown, ListingFormOutput>();

  const price = toNumber(watch('price'));
  const originalPrice = toNumber(watch('originalPrice'));
  const discount = discountPercent(price, originalPrice);
  const hasValidPrice = price >= 1;

  return (
    <View style={{ gap: spacing.md }}>
      <Controller
        control={control}
        name="price"
        render={({ field, fieldState }) => (
          <CustomInput
            label="Selling price"
            placeholder="e.g. 4500"
            value={field.value}
            onChangeText={(value) => field.onChange(toDigits(value))}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            hint="Buyers see this as the asking price."
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={MAX_PRICE_DIGITS}
            leftAccessory={
              <Text
                style={[typography.bodyStrong, { color: colors.textSecondary }]}
              >
                ₹
              </Text>
            }
          />
        )}
      />

      <Controller
        control={control}
        name="originalPrice"
        render={({ field, fieldState }) => (
          <CustomInput
            label="Original price (optional)"
            placeholder="e.g. 7999"
            value={field.value}
            onChangeText={(value) => field.onChange(toDigits(value))}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            hint="Add the price you originally paid to show a discount."
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={MAX_PRICE_DIGITS}
            leftAccessory={
              <Text
                style={[typography.bodyStrong, { color: colors.textSecondary }]}
              >
                ₹
              </Text>
            }
          />
        )}
      />

      <View
        style={{
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
          borderRadius: radii.card,
          borderWidth: 1,
          padding: spacing.md,
          gap: spacing.xs,
        }}
      >
        <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
          Buyers will see
        </Text>
        {hasValidPrice ? (
          <>
            <PriceText
              price={price}
              originalPrice={discount !== null ? originalPrice : undefined}
              size="large"
            />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {discount !== null
                ? `${discount}% off the original price.`
                : 'Add an original price to show a discount.'}
            </Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {formatINR(price)} · No listing fees. You keep 100% of the sale
              amount.
            </Text>
          </>
        ) : (
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Enter a price to preview how the listing will look.
          </Text>
        )}
      </View>
    </View>
  );
}
