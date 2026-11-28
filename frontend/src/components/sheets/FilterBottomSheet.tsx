import { StyleSheet, Text, TextInput, View } from 'react-native';

import { FilterChip } from '@/components/common/FilterChip';
import { PrimaryButton, SecondaryButton } from '@/components/common/PrimaryButton';
import { BottomSheet } from '@/components/sheets/BottomSheet';
import { CATEGORIES } from '@/constants/categories';
import { CONDITION_OPTIONS } from '@/constants/config';
import { LOCATIONS } from '@/constants/locations';
import { useTheme } from '@/theme';
import type { CategoryId, Condition, ProductFilters } from '@/types';

type FilterBottomSheetProps = {
  visible: boolean;
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
};

type PriceFieldProps = {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
};

function PriceField({ label, value, onChange }: PriceFieldProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <View style={styles.priceField}>
      <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <View
        style={[
          styles.priceInputWrap,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: radii.input,
            paddingHorizontal: spacing.sm,
          },
        ]}
      >
        <Text style={[typography.body, { color: colors.textMuted }]}>₹</Text>
        <TextInput
          value={value === undefined ? '' : String(value)}
          onChangeText={(text) => {
            const digits = text.replace(/\D/g, '').slice(0, 7);
            onChange(digits ? Number(digits) : undefined);
          }}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          accessibilityLabel={label}
          style={[typography.body, styles.priceInput, { color: colors.textPrimary }]}
        />
      </View>
    </View>
  );
}

export function FilterBottomSheet({
  visible,
  filters,
  onChange,
  onClose,
  onApply,
  onReset,
}: FilterBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();
  const invalidPriceRange =
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice;

  const activeCount =
    (filters.category ? 1 : 0) +
    filters.conditions.length +
    (filters.city ? 1 : 0) +
    (filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      subtitle={
        activeCount > 0
          ? `${activeCount} ${activeCount === 1 ? 'filter' : 'filters'} active`
          : 'Refine your search'
      }
      scrollable
      footer={
        <View style={styles.footer}>
          <SecondaryButton
            label="Reset"
            onPress={onReset}
            fullWidth={false}
            style={styles.footerButton}
          />
          <PrimaryButton
            label="Apply filters"
            onPress={onApply}
            disabled={invalidPriceRange}
            fullWidth={false}
            style={styles.footerButton}
          />
        </View>
      }
    >
      <View style={{ gap: spacing.lg }}>
        <View style={styles.section}>
          <Text style={[typography.title, { color: colors.textPrimary }]}>
            Category
          </Text>
          <View style={styles.wrap}>
            <FilterChip
              label="All"
              selected={!filters.category}
              onPress={() => onChange({ ...filters, category: undefined })}
            />
            {CATEGORIES.map((category) => (
              <FilterChip
                key={category.id}
                label={category.label}
                selected={filters.category === category.id}
                onPress={() =>
                  onChange({
                    ...filters,
                    category: category.id as CategoryId,
                  })
                }
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[typography.title, { color: colors.textPrimary }]}>
            Price range
          </Text>
          <View style={styles.priceRow}>
            <PriceField
              label="Minimum"
              value={filters.minPrice}
              onChange={(minPrice) => onChange({ ...filters, minPrice })}
            />
            <PriceField
              label="Maximum"
              value={filters.maxPrice}
              onChange={(maxPrice) => onChange({ ...filters, maxPrice })}
            />
          </View>
          {invalidPriceRange ? (
            <Text style={[typography.caption, { color: colors.danger }]}>
              Minimum price cannot be higher than maximum price.
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={[typography.title, { color: colors.textPrimary }]}>
            Condition
          </Text>
          <View style={styles.wrap}>
            {CONDITION_OPTIONS.map((condition) => {
              const selected = filters.conditions.includes(condition);
              return (
                <FilterChip
                  key={condition}
                  label={condition}
                  selected={selected}
                  onPress={() => {
                    const conditions: Condition[] = selected
                      ? filters.conditions.filter((item) => item !== condition)
                      : [...filters.conditions, condition];
                    onChange({ ...filters, conditions });
                  }}
                />
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[typography.title, { color: colors.textPrimary }]}>
            City
          </Text>
          <View style={styles.wrap}>
            <FilterChip
              label="Any city"
              selected={!filters.city}
              onPress={() => onChange({ ...filters, city: undefined })}
            />
            {LOCATIONS.map((location) => (
              <FilterChip
                key={location.city}
                label={location.city}
                selected={filters.city === location.city}
                onPress={() =>
                  onChange({ ...filters, city: location.city })
                }
              />
            ))}
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', gap: 12 },
  footerButton: { flex: 1 },
  section: { gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  priceRow: { flexDirection: 'row', gap: 12 },
  priceField: { flex: 1, gap: 6 },
  priceInputWrap: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
  },
  priceInput: { flex: 1, paddingVertical: 0 },
});
