import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme';

type FilterChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  icon?: ReactNode;
};

export function FilterChip({
  label,
  selected = false,
  onPress,
  onRemove,
  icon,
}: FilterChipProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress ?? onRemove}
      accessibilityRole="button"
      accessibilityLabel={onRemove ? `${label}, remove filter` : label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radii.full,
          paddingVertical: 8,
          paddingHorizontal: spacing.sm,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {icon}
      <Text
        style={[
          typography.captionStrong,
          { color: selected ? colors.primary : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
      {onRemove ? (
        <X size={14} color={selected ? colors.primary : colors.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    minHeight: 36,
  },
});
