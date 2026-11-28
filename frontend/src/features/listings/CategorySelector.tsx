import { StyleSheet, View } from 'react-native';

import { FilterChip } from '@/components/common/FilterChip';
import { CATEGORIES } from '@/constants/categories';
import { useTheme } from '@/theme';
import type { CategoryId } from '@/types';

type CategorySelectorProps = {
  value: string;
  onChange: (category: CategoryId) => void;
};

export function CategorySelector({ value, onChange }: CategorySelectorProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.root, { gap: spacing.xs }]}>
      {CATEGORIES.map((category) => {
        const Icon = category.icon;
        const selected = category.id === value;
        return (
          <FilterChip
            key={category.id}
            label={category.label}
            selected={selected}
            onPress={() => onChange(category.id)}
            icon={
              <Icon
                size={15}
                strokeWidth={2}
                color={selected ? colors.primary : colors.textSecondary}
              />
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', flexWrap: 'wrap' },
});
