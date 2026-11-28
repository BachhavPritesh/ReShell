import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';
import type { Category } from '@/types';

type CategoryCardProps = {
  category: Category;
  selected?: boolean;
  onPress: (category: Category) => void;
  width?: number;
};

export function CategoryCard({
  category,
  selected = false,
  onPress,
  width = 74,
}: CategoryCardProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const Icon = category.icon;

  return (
    <Pressable
      onPress={() => onPress(category)}
      accessibilityRole="button"
      accessibilityLabel={`Browse ${category.label}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          gap: spacing.xs,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconTile,
          {
            backgroundColor: selected ? colors.primary : colors.surfaceMuted,
            borderColor: selected ? colors.primary : colors.border,
            borderRadius: radii.card,
          },
        ]}
      >
        <Icon
          size={23}
          color={selected ? colors.onPrimary : colors.primary}
          strokeWidth={1.8}
        />
      </View>
      <Text
        numberOfLines={1}
        style={[
          typography.micro,
          styles.label,
          { color: selected ? colors.primary : colors.textSecondary },
        ]}
      >
        {category.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  iconTile: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: { fontWeight: '600', textAlign: 'center' },
});
