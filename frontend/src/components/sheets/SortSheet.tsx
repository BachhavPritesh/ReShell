import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/sheets/BottomSheet';
import { SORT_OPTIONS } from '@/constants/config';
import { useTheme } from '@/theme';
import type { SortOption } from '@/types';

type SortSheetProps = {
  visible: boolean;
  value: SortOption;
  onChange: (value: SortOption) => void;
  onClose: () => void;
};

export function SortSheet({
  visible,
  value,
  onChange,
  onClose,
}: SortSheetProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Sort by"
      subtitle="Choose how results are ordered"
    >
      <View style={{ gap: 6, paddingBottom: spacing.sm }}>
        {SORT_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                onChange(option.value);
                onClose();
              }}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected ? colors.primarySoft : 'transparent',
                  borderRadius: radii.input,
                  paddingVertical: spacing.sm + 2,
                  paddingHorizontal: spacing.sm,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.radio,
                  {
                    borderColor: selected ? colors.primary : colors.borderStrong,
                  },
                ]}
              >
                {selected ? (
                  <View
                    style={[
                      styles.radioDot,
                      { backgroundColor: colors.primary },
                    ]}
                  />
                ) : null}
              </View>
              <Text
                style={[
                  typography.body,
                  selected && typography.bodyStrong,
                  { color: selected ? colors.primary : colors.textPrimary },
                ]}
              >
                {option.label}
              </Text>
              {selected ? (
                <Check
                  size={19}
                  color={colors.primary}
                  strokeWidth={2.4}
                  style={styles.check}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  check: { marginLeft: 'auto' },
});
