import { StyleSheet, Text, View } from 'react-native';

import { useTheme, type ThemeColors } from '@/theme';
import type { Condition } from '@/types';

type ConditionBadgeProps = {
  condition: Condition;
};

function getTone(condition: Condition, colors: ThemeColors) {
  switch (condition) {
    case 'Like New':
      return { background: colors.successSoft, foreground: colors.success };
    case 'Excellent':
      return { background: colors.primarySoft, foreground: colors.primary };
    case 'Good':
      return { background: colors.warningSoft, foreground: colors.warning };
    case 'Fair':
    default:
      return { background: colors.surfaceMuted, foreground: colors.textSecondary };
  }
}

export function ConditionBadge({ condition }: ConditionBadgeProps) {
  const { colors, radii, typography } = useTheme();
  const tone = getTone(condition, colors);

  return (
    <View
      accessibilityLabel={`Condition: ${condition}`}
      style={[
        styles.badge,
        {
          backgroundColor: tone.background,
          borderRadius: radii.full,
        },
      ]}
    >
      <Text
        style={[
          typography.micro,
          styles.label,
          { color: tone.foreground },
        ]}
        numberOfLines={1}
      >
        {condition}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 22,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  label: { fontWeight: '700' },
});
