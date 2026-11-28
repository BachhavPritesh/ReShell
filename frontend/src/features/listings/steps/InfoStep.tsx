import { Controller, useFormContext } from 'react-hook-form';
import { Text, View } from 'react-native';

import { CustomInput } from '@/components/common/CustomInput';
import { FormField } from '@/components/common/FormField';
import { CategorySelector } from '@/features/listings/CategorySelector';
import { ConditionSelector } from '@/features/listings/ConditionSelector';
import type {
  ListingFormInput,
  ListingFormOutput,
} from '@/features/listings/listingSchemas';
import { LISTING_LIMITS } from '@/constants/config';
import { useTheme } from '@/theme';

export function InfoStep() {
  const { colors, spacing, typography } = useTheme();
  const {
    control,
    formState: { errors },
  } = useFormContext<ListingFormInput, unknown, ListingFormOutput>();

  return (
    <View style={{ gap: spacing.md }}>
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <View style={{ gap: 4 }}>
            <CustomInput
              label="Title"
              placeholder="e.g. iPhone 13, 128 GB, Midnight"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              maxLength={LISTING_LIMITS.titleMax}
              autoCapitalize="sentences"
              returnKeyType="next"
            />
            <Text
              style={[
                typography.micro,
                { color: colors.textMuted, textAlign: 'right' },
              ]}
            >
              {field.value.length}/{LISTING_LIMITS.titleMax}
            </Text>
          </View>
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <View style={{ gap: 4 }}>
            <CustomInput
              label="Description"
              placeholder="Describe the condition, what’s included, and why you’re selling."
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              multiline
              numberOfLines={6}
              maxLength={LISTING_LIMITS.descriptionMax}
              autoCapitalize="sentences"
            />
            <Text
              style={[
                typography.micro,
                { color: colors.textMuted, textAlign: 'right' },
              ]}
            >
              {field.value.length}/{LISTING_LIMITS.descriptionMax}
            </Text>
          </View>
        )}
      />

      <FormField label="Category" required error={errors.category?.message}>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <CategorySelector
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>

      <Controller
        control={control}
        name="brand"
        render={({ field, fieldState }) => (
          <CustomInput
            label="Brand"
            placeholder="e.g. Apple, Samsung, IKEA"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            maxLength={40}
            autoCapitalize="words"
            returnKeyType="next"
          />
        )}
      />

      <FormField label="Condition" required error={errors.condition?.message}>
        <Controller
          control={control}
          name="condition"
          render={({ field }) => (
            <ConditionSelector
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>
    </View>
  );
}
