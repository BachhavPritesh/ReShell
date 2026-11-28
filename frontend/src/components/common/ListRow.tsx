import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  showChevron?: boolean;
};

export function ListRow({
  title,
  subtitle,
  icon,
  right,
  onPress,
  destructive = false,
  showChevron = true,
}: ListRowProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const titleColor = destructive ? colors.danger : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => [
        styles.row,
        {
          paddingVertical: spacing.sm + 2,
          gap: spacing.sm,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconTile,
            { backgroundColor: destructive ? colors.dangerSoft : colors.primarySoft, borderRadius: radii.sm },
          ]}
        >
          {icon}
        </View>
      ) : null}
      <View style={styles.textBlock}>
        <Text style={[typography.bodyStrong, { color: titleColor }]}>{title}</Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[typography.caption, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress && showChevron && !right ? (
        <ChevronRight size={18} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  iconTile: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  textBlock: { flex: 1, gap: 1 },
});
